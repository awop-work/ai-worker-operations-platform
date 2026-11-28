# Control Plane Backup復旧Runbook

このRunbookは、Control PlaneのDB／ArtifactをBackupから復旧し、安全に新しいExecutionを開始できる状態へ戻すまでの手順を定める。

このRunbookは **Backup Restoreを実行すると判断した後** の手順である。障害発生後に停止継続／Application Rollback／Forward修正／Backup Restoreのどれへ進むかは [Rollback / Recovery 判断Runbook](./rollback-recovery-decision.md) を正本とする。Migration失敗の詳細確認は [Migration・制約・復旧手順](./migration-recovery.md) を参照する。

実環境のS3、VPS、Credential、DNSその他の外部Resourceを操作する場合は、対象Resource、操作、送信Data、費用、副作用について個別明示承認を得てから実行する。

## 1. 安全原則

- DBだけ、Artifactだけの部分復元を成功扱いにしない。
- 復元中は新しいExecution、Commit、Push、PR作成、Artifact登録その他の外部書込みを再開しない。
- Backup Payload、Checksum、世代、削除記録の検証に失敗したBackupを復元しない。
- 復元途中で失敗した場合はSafety markerを解除せず、復旧完了として公開しない。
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

復元処理を開始するときは既存Restore実装の `beginRestoreSafety` を通し、Database置換の外側にdurableなSafety markerを作る。Safety markerが成立しない場合は復元へ進まない。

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

外部ファイルからの復旧に備え、バックアップ取得後と Project 削除後に、稼働中のカタログから次のコマンドで最新の Project 一覧と削除記録を書き出す。毎回、新しい出力先を指定する。削除記録には Project ID を保持し、古い世代を復元するときにも適用する。

```sh
bin/awop-db export-backup-project-state-local "$new_state_file"
```

暗号化されたファイルは元の DB を失っても読める承認済みの保管先へ移し、標準出力の SHA-256 を別の運用記録に保存する。最新の Project 削除まで反映したファイルと照合できるまで、過去のバックアップからサービスを再開しない。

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

Migrationは既存の `docs/dev/migration-recovery.md` と `AWOP-10-02-C0` のDeploy順序に従い、適用済みMigrationを編集・Resetして合わせない。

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

Rust 版で元のカタログ DB を失った場合は、暗号化したバックアップと Step 2 の最新の Project 記録を用意する。引数の Project は取得時のラベルを指定する。削除済みのラベルも使用できる。

DB にある Project が取得ラベルと一致する 1 件だけなら、アーカイブは従来の形式（v1）になる。複数 Project を含む場合やラベルに使った Project がすでに存在しない場合は v2 になる。全体バックアップからの復元には、サービスを旧版に切り戻すときも、最新の Project 削除記録を適用できる Rust 版の復元コマンドを使う。

```text
awop-db restore-backup-file-local <project> <backup-generation-id> <schema-version> <previous-generation> <encrypted-file>
```

次の入力を設定する。

- Step 4 のオフライン鍵を `backup-encryption-key.json` として配置する。標準以外のディレクトリは `AWOP_BACKUP_SECRET_DIRECTORY` で指定する。Artifact 鍵束の資格情報名は `AWOP_ARTIFACT_ENCRYPTION_KEY_CREDENTIAL` で指定する。Artifact の現行鍵・旧鍵はすべてバックアップ鍵と異なる必要がある。バックアップ鍵束の追加設定や元の DB への接続は不要である。
- `AWOP_RESTORE_PROJECT_STATE_FILE` には最新の暗号化 Project 記録、`AWOP_RESTORE_PROJECT_STATE_SHA256` には独立した運用記録で確認した最新のハッシュを指定する。手元のファイルから計算した値をそのまま渡すと、古い記録を検出できない。
- 空の隔離 DB の資格情報名を `AWOP_RESTORE_DATABASE_URL_CREDENTIAL`、新規の隔離 Volume を `AWOP_ARTIFACT_VOLUME_DIRECTORY` で指定する。

コマンドは元の世代の DB と Artifact の整合性を検証し、隔離 DB で削除済み Project の行を取り除いてから DB の制約を適用する。存続する Project の Artifact 本文だけを書き戻し、復元世代を更新する。失敗した場合は復元先を隔離したまま、新しい空の復元先で再試行する。

### Step 6: DBを復元する

既存 `restoreBackupGenerationManually` の順序に従う。

1. `beginRestoreSafety` が成立していることを確認する。
2. 選択世代のDB Snapshotを復元する。
3. DB復元成功時刻を `database_restored_at` として記録する。

DB復元後に後続工程が失敗しても、この時点でサービスを再開しない。

### Step 7: 削除記録を再適用する

Backup世代に含まれるArtifact削除記録を、Artifact本文を提供する前に再適用する。

削除済みArtifactを新しい復元世代へ復活させない。削除記録の再適用に失敗した場合は復旧失敗としてSafety markerを維持する。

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

Restore Generation更新と失効処理が成功した後だけ `completeRestoreSafety` を行う。

途中失敗時は `markRestoreUnsafe` の安全境界を維持し、Safety markerを手動で消して成功扱いにしない。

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
- Safety marker完了失敗
- Migration状態不明
- Application Health失敗
- 旧世代のSession／Result／Event等を受理する
- Runner再認証またはローカル照合未完了

復旧中の失敗を解消するために、適用済みMigrationを書き換えたり、DBをResetしたり、Safety markerを推測で解除したりしない。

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
