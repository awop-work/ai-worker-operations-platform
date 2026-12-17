# Control Plane Backup復旧Runbook

このRunbookは、Control PlaneのDB／ArtifactをBackupから復旧し、安全に新しいExecutionを開始できる状態へ戻すまでの手順を定める。

このRunbookは **Backup Restoreを実行すると判断した後** の手順である。障害発生後に停止継続／Application Rollback／Forward修正／Backup Restoreのどれへ進むかは [Rollback / Recovery 判断Runbook](../recovery/rollback-recovery-decision.md) を正本とする。Migration失敗の詳細確認は [Migration・制約・復旧手順](../recovery/migration-recovery.md) を参照する。

実環境のS3、VPS、Credential、DNSその他の外部Resourceを操作する場合は、対象Resource、操作、送信Data、費用、副作用について個別明示承認を得てから実行する。

## 1. 安全原則

- DBだけ、Artifactだけの部分復元を成功扱いにしない。
- 復元中は新しいExecution、Commit、Push、PR作成、Artifact登録その他の外部書込みを再開しない。
- Backup Payload、Checksum、世代、削除記録の検証に失敗したBackupを復元しない。
- 復元途中で失敗した場合は、復元先DBとVolumeの隔離および元環境の書き込み停止を維持する。
- 復元前のSession、Credential、Execution、Lease、Command、Result、Event、Artifact、Git報告を新しい状態へ持ち越さない。
- Secret、Credential、Backup暗号化鍵、接続URL、Raw LogをRunbook Evidenceへ記録しない。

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

時刻と結果だけを記録し、Secret、接続先Credential、Raw Log、絶対Local Pathは記録しない。

## 3. 復旧手順

### Step 1: 復旧開始と書込み停止

1. `recovery_started_at` を記録する。
2. 新しいExecutionと外部書込みを開始しない状態にする。
3. 実行中Taskは復旧完了まで再開しない。
4. 書込み停止を確認した時刻を `writes_blocked_at` として記録する。

元環境の書き込み停止がサービス再起動後も維持されることを確認する。復元先には元環境と分離した空のDBと隔離Volumeを用意する。Step 11以降を隔離環境で確認してから、利用者向けのサービスを切り替える。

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

DB 全体の定期取得はインスタンスにつき 12 時間に 1 回とし、手動取得と合わせて直近の検証済み成功 5 世代を保持する。取得時に渡した Project ID はアーカイブを識別するラベルとして記録する。ラベルに使った Project を削除しても、他の Project を含む世代は保持される。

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

選択したBackup Generation IDを記録し、`backup_generation_selected_at` を残す。

### Step 3: VPS消失時だけ実行環境を再構築する

VPS自体が利用不能な場合だけ、承認済みReleaseを再Deployできる環境を用意する。

最低限、次を復旧可能にする。

- Control Plane／Webの対象Release
- PostgreSQL
- Artifact Volume
- Caddy／TLS入口
- 適用済みMigrationと対象Releaseの互換状態
- S3へ接続するための承認済みCredential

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

復号失敗、認証Tag不一致、Checksum不一致、Artifact欠落、Consistency Point不一致は成功扱いにしない。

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

復元コマンドは、DBの復元中に現行台帳と照合して削除済みProjectの行を除外する。Backupに含まれるArtifactの削除記録は復元後のDBと照合し、該当する本文を新しいVolumeへ書き戻さない。

### Step 8: Artifactを復元する

Artifact Manifestと検証済みPayloadを対応付け、必要なArtifact本文を復元する。

Manifestに対応するPayloadがない、Digest／byte sizeが一致しない場合は復旧を失敗させる。

全Artifactの提供が成功した時刻を `artifacts_restored_at` として記録する。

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
6. 復元前世代からの更新が拒否される。

完了時刻を `application_health_verified_at` として記録する。

Health成功だけでは再開Gateを通さない。

### Step 12: Browser利用者を再ログインさせる

復元前Browser Sessionは使用しない。

Browser利用者は再ログインし、現在のProject Membership／Roleで認可を受け直す。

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

復元前Executionをそのまま再開しない。再開する場合は新しいExecutionとして開始する。

照合が完了した時刻を `reconciliation_completed_at` として記録する。

## 4. 再開Gate

次をすべて満たすまで新しいExecutionと外部書込みを許可しない。

- 選択Backup世代の整合性検証が成功している
- DBとArtifactが同じ世代から復元されている
- 削除記録がArtifact提供前に再適用されている
- Restore Generationが更新されている
- 復元前Session／Credential／Execution／Lease／Commandが失効している
- Migration状態とApplication Healthが正常
- Browser再ログインが必要な利用者に旧Sessionを許可していない
- Runner再認証が完了している
- Checkpoint／Worktree／Local Git／Remote照合が完了している
- 旧Restore Generationからの更新拒否を確認している
- 未確認の外部Git副作用が残っていない

全条件を満たした時刻を `resume_ready_at` とする。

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

必要なら別の検証済みBackup世代を選ぶが、その場合は選択理由を記録し、Step 2からやり直す。

## 6. 復旧演習で残すEvidence

次を記録する。

- Release／Commit
- Backup Generation ID
- Backup取得時刻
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
