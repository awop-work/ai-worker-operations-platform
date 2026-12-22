# Control Plane Backup復旧Runbook

このRunbookは、Control PlaneのDB／ArtifactをBackupから復旧し、安全に新しいExecutionを開始できる状態へ戻すまでの手順を定める。

このRunbookは **Backup Restoreを実行すると判断した後** の手順である。障害発生後に停止継続／Application Rollback／Forward修正／Backup Restoreのどれへ進むかは [Rollback / Recovery 判断Runbook](../recovery/rollback-recovery-decision.md) を正本とする。Migration失敗の詳細確認は [Migration・制約・復旧手順](../recovery/migration-recovery.md) を参照する。

実環境のS3、VPS、Credential、DNSその他の外部Resourceを操作する場合は、対象Resource、操作、送信Data、費用、副作用について個別明示承認を得てから実行する。

## 1. 安全原則

- DBだけ、Artifactだけの部分復元を成功扱いにしない。
- 復元中は新しいExecution、Commit、Push、PR作成、Artifact登録その他の外部書込みを再開しない。
- Backup Payload、Checksum、世代、削除記録の検証に失敗したBackupを復元しない。
- 復元途中で失敗した場合は、復元先DBとVolumeの隔離および元環境の書き込み停止を維持する。
- 復元前のSession、Credential、Execution、Lease、Commandを再利用しない。旧復元世代からのResult、Event、Artifact、Git報告を受け付けない。
- Secret、Credential、Backup暗号化鍵、接続URL、Raw LogをRunbook Evidenceへ記録しない。

### 復元候補のRPO確認

本番のRPOは最大12時間。運用担当者は、選択した世代のDBとArtifactの整合点から障害発生までの時間差を記録する。障害後も書き込みが続いた場合は、書き込み停止までの変更も含めて失われ得る範囲を確認する。保存処理の完了時刻を整合点に使わない。

12時間を超えたら目標未達と記録し、失われる変更の影響を[復元の判断](../recovery/rollback-recovery-decision.md)で再評価する。時刻や影響が不明な間は停止を維持する。

## 2. RTO測定区間

RTOの具体的な目標時間は本Runbookでは決めない。復旧演習で次の区間を測定し、実測結果から後続Decisionで確定する。

- **開始:** 運用担当が障害復旧を開始し、最初の安全化操作へ着手した時刻 `recovery_started_at`
- **終了:** 本Runbookの全再開Gateを満たし、新しいExecutionを許可できると判定した時刻 `resume_ready_at`

ApplicationのProcess起動やHTTP Health成功だけではRTO終了としない。Restore Generation更新、旧状態失効、Browser再ログイン、Runner再認証、Checkpoint／Worktree／Local Git／Remote照合まで完了して初めて終了とする。

復旧演習では少なくとも次の時刻を安全なEvidenceとして記録する。

- `recovery_started_at`
- `writes_blocked_at`
- `backup_generation_selected_at`
- `backup_integrity_verified_at`
- `database_restored_at`
- `artifacts_restored_at`
- `restore_generation_advanced_at`
- `application_health_verified_at`
- `reconciliation_completed_at`
- `resume_ready_at`

時刻はタイムゾーンを揃える。停止中は終了時刻と実測RTOを未確定とし、再試行でも開始時刻を取り直さない。

## 3. 復旧手順

### Step 1: 復旧開始と書込み停止

1. 判断Runbookで記録した `recovery_started_at` を引き継ぐ。
2. 新しいExecutionと外部書込みを開始しない状態にする。
3. 実行中Taskは復旧完了まで再開しない。
4. `writes_blocked_at` を引き継ぎ、停止が続いていることを確認する。

元環境の書き込み停止がサービス再起動後も維持されることを確認する。復元先には元環境と分離した空のDBと新しい隔離Volumeを用意する。利用者向けの切り替えは§4の再開条件をすべて満たしてから行う。

### Step 2: 復元するBackup世代を選ぶ

復元候補は次をすべて満たす世代だけとする。

- Capture boundaryが `CAPTURED`
- DB Snapshot Payloadが存在する
- Artifact ManifestとArtifact Payloadが一対一で対応する
- DB／Artifactが同じConsistency Pointに属する
- DB／ArtifactのChecksumとbyte sizeが一致する
- 削除記録が同じBackup世代に含まれる
- Restore Candidateとして既存検証を通過する

保存済みの世代を調べるときは、対象 Release の Control Plane と同じ資格情報設定で次を実行する。

```sh
bin/awop-db inspect-backups-local "$project_id"
```

Rust 版のこのコマンドは、DB 全体の成功世代と、指定した Project に属する従来形式の成功世代を検査し、破損した世代と原因を返す。終了コード 1 のときは出力を確認する。

本番ではインスタンスごとに12時間間隔でDB全体とArtifactを同時に取得する。Stagingでは運用者が手動で取得し、本番とバケット・鍵を分ける。送信前に専用鍵でAES-256-GCM暗号化し、TLSで非公開のS3に保存する。手動取得を含む直近の検証済み成功5世代を保持し、6世代目以降は保存成功後だけ最古の成功分を削除する。失敗時も直前の成功分を残す。

取得時に渡した Project ID はアーカイブを識別するラベルとして記録する。ラベルに使った Project を削除しても、他の Project を含む世代は保持される。

#### Rust 版の Project 削除台帳

Project 削除を受け付ける前に、承認済みの Amazon S3 Standard 東京リージョンのバックアップバケットに、インスタンス専用の台帳を用意する。API と復元 CLI の `AWOP_BACKUP_DELETION_INSTANCE` には同じ固定 ID を指定する。`AWOP_BACKUP_DELETION_SOCKET` は信頼するサービスだけが利用できる Unix ソケットの絶対パスとする。署名付き転送サービスはソケットへの `GET` と `PUT /awop-recovery/<instance>/project-deletions-v1` を、指定したバケットの同じキーに TLS で転送する。GET は毎回 S3 の現行オブジェクトを読み、ETag を返す。PUT は `If-Match` または `If-None-Match: *` をそのまま S3 に送り、保存が確定した場合だけ 200 を返す。キャッシュ、ローカルディスクへの退避、過去バージョンの読み出しは使わない。台帳にはバックアップ鍵で暗号化したインスタンス ID と処理中・削除済みの Project ID が入る。

初回導入時は書き込みを止め、稼働中の主 DB と既存の運用記録を照合する。未使用の保管先に対し `bin/awop-db init-project-deletion-ledger-local` を一度実行し、既知の削除 ID を登録する。導入後は作成・削除・過去の版への差し戻しを許可せず、現行 ETag を指定した更新だけを許可する。台帳紛失時に同じ ID で作り直すと過去の削除が失われるため、復旧を止める。暗号化後の台帳サイズの上限は 8 MiB で、超過した書き込みは失敗する。既存の削除 ID を削って再試行してはならない。

削除APIは主DBのコミット前に対象IDを台帳へ「処理中」として登録する。DBの削除記録と添付の消去待ちを同時に保存し、添付の消去後に台帳を「削除済み」に更新する。消去や更新の完了を確認できない場合、APIは503を返す。

**削除が確定しない場合の申請と対応**

顧客は[削除保留](../../requirements/02-project-access.md#48-projectの削除保留)中も運営に直接対応を申請できる。対象のProject ID、削除を依頼した日時、画面に表示された保留理由を分かる範囲で伝える。削除失敗時に運営へ自動通知しない。申請によって通常の削除権限を変えたり、上位Roleを付与したりしない。

運営担当者は申請元の顧客を確認し、申請内容を元の削除依頼と照合する。対象のProject IDで稼働中の主DBを確認し、以下の手順で対応を判断する。申請元、対象、主DBの状態のいずれかが不明なら調査にとどめる。

1. **Projectが残っている**　[通常の削除条件](../../requirements/02-project-access.md#46-project削除と管理者による参加者削除)を満たしたら、現在のProject AdminだけがProject設定から再試行する。運営担当者は台帳だけを確定しない。
2. **Projectがない**　運営担当者が主DBの削除記録を確認する。記録がなければ台帳を確定せずに原因を調査する。記録があれば、同じIDの添付の消去待ち（`project_artifact_purge`）をすべての復元世代で確認する。
3. **消去待ちが1件以上ある**　Control Planeの通常の復旧処理で添付の消去が終わるのを待つ。復元世代の違い、IDの再利用、本体の差し替えで止まった場合は、運営担当者が対象の世代と保管先を調査する。消去待ちの行を手動で消したり、別のボリュームに処理を向けたりしない。
4. **消去待ちが0件で台帳が未確定**　運営担当者が同じIDで `bin/awop-db reconcile-project-deletion-local <project>` を実行する。コマンドは主DBを読み取り専用で再照合する。削除記録がない、Projectが残る、旧世代や対象不一致を含め消去待ちがある、または照合できない場合は、台帳を変更せず失敗する。失敗の原因が解消したら同じIDで再実行する。確定済みなら結果は変わらない。

運営担当者は判断と未確認事項を記録する。削除記録があり、Projectがなく、全世代で消去待ちが0件で、S3の現行台帳でも「削除済み」と確認できた場合に限り、Project Adminに完了を知らせる。

削除が未確定の間や現行台帳を取得できない間は[復元](../../requirements/10-deployment-and-quality.md#189-定期バックアップと復元)を止め、復元先の隔離を維持する。データの修復は対象と作業内容について個別に承認を得てから行う。

バックアップ取得後に次のコマンドで Project 一覧を新しいファイルに書き出す。台帳導入前の一覧を使う場合は、稼働中の主 DB から台帳に紐付いた一覧を取り直してから切り替える。

```sh
bin/awop-db export-backup-project-state-local "$new_state_file"
```

暗号化されたファイルは元の DB を失っても読める承認済みの保管先へ移し、標準出力の SHA-256 を別の運用記録に保存する。復元 CLI はこの一覧と S3 の現行台帳を照合する。一覧を書き出した後に削除が成功した Project も復元対象から除く。復元中は元のサービスの書き込みを停止しておく。台帳へ接続できるまで、Project削除と台帳を必要とする復元は停止する。

原則として最も新しい検証済み成功世代を選ぶ。障害原因がその世代にも含まれる可能性がある場合は、自動的に古い世代へ切り替えず、運用担当が対象世代と影響を確認して選び直す。

選択したBackup Generation IDと `backup_generation_selected_at` を記録する。選び直した場合はRPOと[判断Runbookの§7](../recovery/rollback-recovery-decision.md)の条件を再確認する。

#### 改善提案のIssue送信台帳

Issue連携を利用した環境では、運用担当者が `AWOP_PLATFORM_ISSUE_LEDGER` の指す台帳を、DBの復元で巻き戻らず、VPSを失っても参照できる場所に保全する。環境ごとに保存先を分け、作成・終了の試行、拒否、結果と集約の対応を一緒に保つ。Project削除台帳とは用途が異なる。

元環境の送信を止めた時点まで記録が揃っているかを確認する。台帳の欠落、破損、別環境の混入、保存時点のずれを否定できない場合は、Issue連携を起動しない。空の台帳やDBと同じ時点の古い写しで送信を再開しない。隔離先での起動確認では `AWOP_PLATFORM_ISSUE_LEDGER` を設定せず、Step 15の照合と§4の判断が済むまで自動送信を止める。

### Step 3: VPS消失時だけ実行環境を再構築する

VPS自体が利用不能な場合だけ、承認済みReleaseを再Deployできる環境を用意する。

最低限、次を復旧可能にする。

- Control Plane／Webの対象Release
- PostgreSQL
- Artifact Volume
- Caddy／TLS入口
- 適用済みMigrationと対象Releaseの互換状態
- S3へ接続するための承認済みCredential
- Issue連携を利用していた場合は、元環境の停止時点までの[Issue送信台帳](#改善提案のissue送信台帳)と、その環境専用の参照設定

Migrationは既存の `operations/recovery/migration-recovery.md` と `AWOP-10-02-C0` のDeploy順序に従い、適用済みMigrationを編集・Resetして合わせない。

### Step 4: Backup暗号化鍵を準備する

通常時はVPS上の次のSecret fileを使用する。

`/etc/awop/secrets/backup-encryption-key.json`

条件:

- directory mode: `0700`
- file mode: `0600`
- owner: Control Plane実行ユーザー
- fields: `version`, `keyBase64`
- `keyBase64` はBase64 decode後32 bytes

VPS消失時はOffline recovery copyから同一key/versionを復元する。

Secret fileが欠落、読取不能、形式不正、鍵長不一致の場合は復旧を停止する。別の鍵を推測・生成して既存Backupの復号を試みない。

### Step 5: S3から対象Backupを取得し復号・検証する

1. Amazon S3 Standard東京 `ap-northeast-1` の承認済みBackup Bucketから、Step 2で選択した世代を取得する。
2. 既存Application側AES-256-GCM復号を使ってPayloadを復号する。
3. DB Snapshot、Artifact Payload、Manifest、Checksum、Consistency Point、削除記録を検証する。
4. 全検証成功時だけ `backup_integrity_verified_at` を記録する。

復号失敗、認証Tag不一致、Checksum不一致、Artifact欠落、Consistency Point不一致のいずれかで停止する。検証後、元環境の書き込み停止と復元先の隔離を再確認する。

以下のどちらの経路でも、復元時にCLIが同じインスタンスのS3の現行削除台帳を再照合する。取得・復号・照合ができない場合や削除が1件でも未確定の場合はDBと添付を復元せず、復元世代も進めない。古い台帳や保存時の一覧だけで続行しない。

Rust 版で元のカタログ DB を失った場合は、暗号化したバックアップ、取得後に書き出した Step 2 の Project 記録、同じインスタンスの現行台帳を用意する。引数の Project は取得時のラベルを指定する。削除済みのラベルも使用できる。

DB にある Project が取得ラベルと一致する 1 件だけなら、アーカイブは従来の形式（v1）になる。複数 Project を含む場合やラベルに使った Project がすでに存在しない場合は v2 になる。全体バックアップからの復元には、最新のProject削除記録を適用するRust版の復元コマンドを使う。

```text
awop-db restore-backup-file-local <project> <backup-generation-id> <schema-version> <previous-generation> <encrypted-file>
```

次の入力を設定する。

- Step 4 のオフライン鍵を `backup-encryption-key.json` として配置する。標準以外のディレクトリは `AWOP_BACKUP_SECRET_DIRECTORY` で指定する。Artifact 鍵束の資格情報名は `AWOP_ARTIFACT_ENCRYPTION_KEY_CREDENTIAL` で指定する。Artifact の現行鍵・旧鍵はすべてバックアップ鍵と異なる必要がある。バックアップ鍵束の追加設定や元の DB への接続は不要である。
- `AWOP_RESTORE_PROJECT_STATE_FILE` には対象世代の取得以後に書き出した暗号化 Project 記録、`AWOP_RESTORE_PROJECT_STATE_SHA256` にはそのファイルのハッシュを独立した運用記録から指定する。以後の削除は S3 の現行台帳から取得する。
- 空の隔離 DB の資格情報名を `AWOP_RESTORE_DATABASE_URL_CREDENTIAL`、新規の隔離 Volume を `AWOP_ARTIFACT_VOLUME_DIRECTORY` で指定する。

復元元のカタログDBが使える場合は、別の空DBと隔離Volumeを用意し、`awop-db restore-backup-local <project> <backup-generation-id> <schema-version> <previous-generation>` を使う。両コマンドとも、Step 6からStep 9の処理を一度の実行で行う。終了時の結果から確認できた時刻を記録する。失敗した場合は復元先を隔離し、新しい空の復元先で再試行する。

### Step 6: DBを復元する

Rustの復元コマンドは、Backupの整合性と隔離DBの条件を確認してから、選択世代のDB Snapshotを復元する。DB復元の成功を確認できた時刻を `database_restored_at` として記録する。

DB復元後に後続工程が失敗しても、この時点でサービスを再開しない。

### Step 7: 削除記録を再適用する

復元コマンドは保存世代を部分的に書き換えず、保存後の削除も含めて現行台帳を適用する。利用者への提供前に次を照合する。

- 削除済みProjectのDB行、添付、収集待ちの報告が復元先にない。
- 保存時に[受付済みのお問い合わせ](../../requirements/16-awop-feedback.md#243-お問い合わせの閲覧)は、削除済みの報告元が「削除済みのProject」に置き換わり、手順名・症状・改善案が残る。
- Artifactの削除記録を復元後のDBと照合し、削除対象の本文を新しいVolumeへ書き戻さない。旧復元世代の消去待ちを新しいVolumeに適用しない。同じ添付IDでも存続Projectのファイルを消さない。

### Step 8: Artifactを復元する

Artifact Manifestと検証済みPayloadを対応付け、必要なArtifact本文を復元する。

Manifestに対応するPayloadがない、Digest／byte sizeが一致しない場合は復旧を失敗させる。

対象のArtifactをすべて隔離先に復元した時刻を `artifacts_restored_at` として記録する。まだ利用者には提供しない。

### Step 9: Restore Generationを更新し旧状態を失効させる

DBとArtifactの復元成功後にだけRestore Generationを1世代進める。

既存実装に従い、少なくとも次を失効またはWAITING化する。

- Browser Application Session
- Runner Session
- Runner Device Credential
- 復元前Execution
- Lease
- Runnable Queue Entry
- 未完了Command

実行中だったTaskはWAITINGとする。旧Restore Generationを持つResult、Event、Artifact、Git報告を受理しない。

Restore Generation更新完了時刻を `restore_generation_advanced_at` として記録する。

### Step 10: Restore Safetyを完了する

復元コマンドの正常終了と出力された復元世代を確認してから、隔離環境でアプリケーションの確認へ進む。サービスを利用者に再公開するまで元環境の書き込み停止と復元先の隔離を維持する。

### Step 11: ApplicationとMigration状態を確認する

Control Plane／Webを対象Releaseで起動し、次を確認する。

1. Application Processが正常に起動する。
2. 公開経路が期待どおり応答する。
3. `/api/health` が成功する。
4. Migration statusに予期しないFailed／Pendingがない。
5. Restore Generationが現在値として参照できる。
6. 存続Projectでも旧Session・Credentialによる認証と旧復元世代のCommand、Result、Event、Artifact、Git操作報告が拒否され、状態が変わらない。

完了時刻を `application_health_verified_at` として記録する。

Health成功だけでは再開Gateを通さない。

### Step 12: Browser利用者を再ログインさせる

復元前Browser Sessionは使用しない。

Browser利用者は再ログインし、現在のProject Membership／Roleで認可を受け直す。

隔離先で権限のある利用者が存続Projectのチケットを開き、添付本文を読み出す。保存時のデータと一致することを確認し、本文を記録せずに結果を残す。運用担当者はStep 7の除外・置換結果も照合する。

### Step 13: Runnerを再認証する

Runner OwnerはWebから既存Runnerを再認証する。

- Runner IDは維持する。
- 新しいRunner Device Credentialを発行する。
- 復元前Credentialは使用しない。
- B-06承認済みの対応環境、Version、checksum、署名、notarization条件を満たさないRunnerを有効化しない。

### Step 14: Runnerのローカル状態を照合する

WAITINGとなったTaskごとに、少なくとも次を照合する。

- Checkpoint
- Worktree
- Local Git
- Remote基準Branch
- 未確認のCommit／Push／PR操作
- 復元後のTask／Execution状態

Taskごとに照合結果、WAITINGの解除条件と再開工程を記録する。復元前Executionをそのまま再開しない。再開する場合は新しいExecutionとして開始する。

### Step 15: 改善提案とIssueの対応を確認する

Issue連携を利用していた場合は、外部への送信を止めたまま、運用担当者が[元の操作と結果](../../requirements/16-awop-feedback.md#245-採用と検証)を確認する。

1. 復元したDBに収集待ちの報告や受付済み・未集約の問い合わせがあれば、Step 7の削除分の除外を確認する。存続分は、保存後に集約されていた可能性がある。再集約で提案IDや作成操作IDが変わっても、新規の送信と判断しない。
2. 自動集約の対応、元の提案と操作、作成先リポジトリ、Issue ID・番号を送信台帳と照合する。同じ本文でも手動で分けた提案をまとめない。既に作成済みなら再作成しない。作成と終了の記録は別々に確認する。
3. 見送りの予約期限が過ぎても、未送信とは限らない。元の試行が適用されず、対象のIssueが開いていると確認できた場合だけ、現在の管理者登録・権限・復元世代を確認する。古い権限で再送したり、予約を手作業で消したりしない。
4. 元の対応や結果が不明なら「確認中」のまま、作成・終了の送信と競合する判断を止める。台帳を失った場合も同じ扱いとし、不明点と次の確認担当者を記録する。

Runnerと該当する外部操作の照合がすべて完了した時刻を `reconciliation_completed_at` として記録する。

## 4. 再開Gate

次をすべて満たすまで新しいExecutionと外部書込みを許可しない。

- 選択Backup世代の整合性検証が成功している
- DBとArtifactが同じ世代から復元されている
- 現行台帳との照合が完了し、Step 7の除外・置換と存続Projectのデータ・添付の読み取りを確認している
- Restore Generationが更新されている
- 復元前Session／Credential／Execution／Lease／Commandが失効している
- Migration状態とApplication Healthが正常
- Browserで再ログインし、現在の権限を確認している
- Runner再認証が完了している
- Checkpoint／Worktree／Local Git／Remote照合が完了している
- 旧Restore Generationからの更新拒否を確認している
- 未確認の外部Git副作用が残っていない
- Issue連携を利用していた場合、Step 15で送信台帳と元の操作・結果を照合し、重複送信のおそれが残っていない

運用担当者が全条件を確認し、新しいExecutionを許可できると判断した時刻を `resume_ready_at` とする。切り替え後も元環境の書き込みは止め、状態を更新するWorkflow Controllerは1台だけとする。

`resume_ready_at - recovery_started_at` を復旧演習のRTO実測値として記録する。RTOの合否閾値は別Decisionで承認されるまで確定しない。

## 5. 失敗時の扱い

次のいずれかでは再開しない。

- Backup復号またはIntegrity検証失敗
- DB／Artifactの部分復元
- 削除記録の再適用失敗
- Restore Generation更新失敗
- 復元コマンドの終了失敗、または復元世代の不一致
- Migration状態不明
- Application Health失敗
- 旧世代のSession／Result／Event等を受理する
- Runner再認証またはローカル照合未完了

復旧中に失敗したら復元先の隔離と受付停止を維持する。適用済みMigrationと元DBは保持する。

現行台帳が不明な場合や削除が未確定の場合は、世代を替えても復元できない。原因の解消を確認し、[復元の判断](../recovery/rollback-recovery-decision.md)からやり直す。別の検証済みBackup世代を選ぶ場合は選択理由を記録する。

## 6. 復旧演習で残すEvidence

次を記録する。

- Release／Commit
- Backup Generation ID
- Backup取得時刻、整合点、障害発生時刻、失われ得る時間幅とRPO判定
- 現行台帳の照合時刻と結果、削除分の除外・置換、存続分の読み取り結果
- Issue連携の利用有無、送信台帳の保全時点と対象環境、作成・終了別の照合結果、送信を止めた件数と理由。問い合わせ本文と認証情報は記録しない
- 停止・復元・再開の判断者、時刻、理由、未確認事項と次の確認担当者
- Restore前後のRestore Generation
- 使用したMigration Version
- 各RTO測定時刻
- DB／Artifact／Checksum検証結果
- 失効件数のSummary
- Browser再ログイン確認結果
- Runner再認証／照合結果
- 再開Gateの各結果
- 最終的な実測RTO

次は記録しない。

- Backup暗号化鍵
- AWS Access Key／Secret Access Key
- DB Password／接続URL
- Session／Credential本文
- Raw Log
- Worktreeの絶対Path
- 未加工Artifact本文

本Runbookの第三者再現確認は `AWOP-10-09-C1` で実施する。C0のRecovery横断回帰と実環境承認が完了するまでは、本Runbook本文の完成をRelease ReadinessのPASSとして扱わない。

## 7. 削除前の世代を使う机上確認

別の担当者が次の仮想記録を時刻順に読み、判断Runbookの§7で復元可否を、本書の§4で再開可否を判定する。時刻は同日・日本時間。操作や通信は行わない。公開前には別途、個別承認を得て[Stagingで実際のS3から手動復元する試験](../../requirements/11-release-plan.md#193-s3からの復元)を行う。

| 時刻 | 仮想記録と確認点 |
| --- | --- |
| 08:00 | 復元世代7。Project AのチケットA1と添付A2、Project BのチケットB1と添付B2を同じ整合点の暗号化世代Gに保存。Aには収集待ちの報告と受付済みの問い合わせが各1件あり、Bには実行中のTaskがある。 |
| 08:05 | AとBを含む暗号化Project一覧を書き出し、SHA-256を別に保管。 |
| 09:00 | Aだけの削除を申請。次の保存はまだない。以下の台帳の状態を各ケースで独立に判定する。 |
| 11:00 | 障害発生。以後の書き込みはない。Gの整合点との差は3時間で、本番のRPO目標（最大12時間）以内。 |
| 11:02 / 11:05 | 運用担当者が新規受付の停止に着手し、元環境の書き込み停止を確認。復旧時間の起点は11:02。 |
| 11:10 | DBと移行履歴は確認済み。現行Schemaに互換性がなく、切り戻しとデータを保つ修正では復旧できない。Gは検証済みの復元候補で、変更を失う影響は許容済み。空DBと新しいVolumeを元環境から隔離し、現行台帳を確認する。 |

**停止するケース**　台帳を取得できない場合と、Aが「処理中」の場合をそれぞれ試す。どちらもGを復元せず、復元世代は7のまま。書き込み停止と隔離を維持し、停止理由と未確認事項を残す。終了時刻は記入しない。

**Aの削除が確定したケース**　現行台帳でAが「削除済み」、Bは存続、未確定の削除は0件とする。

| 時刻 | 期待する結果 |
| --- | --- |
| 11:12 / 11:18 | Gを選択し、復号と整合性の検証に成功。次の保存前にS3から隔離先へGを手動復元する。CLIの再照合で台帳が読めなくなればここでも停止する。 |
| 11:22 / 11:25 / 11:26 | DB、添付の順に復元し、復元世代を7から8へ更新。A1、A2、Aの収集待ちはなく、受付済み1件の報告元は「削除済みのProject」。 |
| 11:30 | Healthと移行状態は正常。Bの旧実行結果を拒否し、実行中だったTaskはWAITING。再認証と照合が残るため再開不可。 |
| 11:36 / 11:40 | Webに再ログインしてB1とB2を読み、保存時の内容と照合。再起動後も除外・読み取り結果は同じ。所有者が同じRunner IDで再認証。 |
| 11:45 / 11:47 | 手元とRemoteの照合が完了し、未確認のGit操作は0件。運用担当者が§4の全条件を確認し、世代8の新規実行を許可できると判定。復旧時間は11:02から11:47までの45分。 |

上の例ではIssue連携を利用していない。別のケースとして、Bの報告がGの保存時には収集待ち、または受付済み・未集約で、保存後にIssueを作成した場合を試す。VPSを失っても元の作成を確認できた場合は再作成しない。結果が不明な場合と台帳の最新性が分からない場合は送信を止め、再開時刻を記入しない。

確認者は§6に沿って判断と根拠を記録する。B2が読めない場合や世代7の結果を受理した場合にも、再開不可と判断できることを確認する。例の45分はRTOの目標値に使わない。
