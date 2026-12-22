# Rollback / Recovery 判断Runbook

このRunbookは、障害発生後に **停止継続 / Application Rollback / Forward修正 / Backup Restore** のどれへ進むかを決める入口手順である。

Backup Restoreを選んだ後の具体的な復元操作は [Control Plane Backup復旧Runbook](../backup/control-plane-recovery.md) を正本とする。Migrationそのものの検査・失敗状態確認は [Migration・制約・復旧手順](./migration-recovery.md) に従う。

## 1. 最初に行うこと

運用担当者は最初の安全確保に着手した時刻を `recovery_started_at` として記録する。障害原因の推測より先に、次を停止する。

- 新しいExecution
- Commit / Push / PR作成
- Artifact登録
- 改善提案のIssue作成・終了と、結果を確認できない操作の再送
- Migrationの追加適用
- その他の外部書込み

実行中Taskは安全確認が終わるまで再開しない。元環境の書き込み停止を確認した時刻を `writes_blocked_at` として記録し、復元手順へ移っても両時刻を引き継ぐ。

Rust Release では `bin/awop-db status-local prisma/migrations` で履歴を読み、`bin/awop-db check-local prisma/migrations` で同梱 SQL の checksum と照合する。新規受付を閉じた後は `bin/awop-db check-drain-local` で実行、Lease、Finalizer、Remote Cancel、結果不明の指示、安全キューの残件を確認する。これらはサービスと同じ DB 資格情報設定で実行する。終了コード1は未適用、不整合、残件、検査失敗のいずれかを示すため、各コマンドの診断に従う。

`awop-ops` リポジトリのルートで実行する `scripts/awop-ops recovery-decision` は、確認した事実を標準入力の JSON から読み、復旧手段と理由を返す。たとえば移行状態が不明なら次の入力の結果は `continue-stopped` となる。

```json
{"migrationState":"unknown","priorReleaseCompatibility":"unknown","applicationOnlyFailure":false,"dataPreservingForwardFixPossible":false,"restoreCandidateVerified":false,"restoreRequired":false}
```

`migrationState` は `known` または `unknown`、`priorReleaseCompatibility` は `compatible`、`incompatible`、`unknown` のいずれか。復元候補の判定には `scripts/awop-ops backup-gate` を使う。標準入力には `generationId`、`targetRelease`、`migrationVersion`、`status` と、整合性検査の結果を示す真偽値 `integrityVerified`、`restoreCandidate`、`databaseSnapshot`、`artifactPayload`、`checksum`、`deletionRecord`、`sameConsistencyPoint`、`synthetic` を渡す。標準出力の `true` が候補の条件を満たす。両コマンドとも判定だけを行い、復元操作は担当者が行う。

## 2. 判断フロー

```text
障害を検知
   |
   v
新規Execution・外部書込みを停止
   |
   v
DB / Migration状態を安全に確認できる？
   |
   +-- NO / 不明 --> 停止継続
   |                 Read-only確認とReviewへ
   |                 Reset / 履歴の書き換え / 自動Rollbackは禁止
   |
   +-- YES
        |
        v
現在Schemaは対象Applicationまたは直前の検証済みReleaseと互換？
        |
        +-- 不明 --> 停止継続
        |
        +-- YES
        |    |
        |    v
        |  Applicationだけの問題で、直前Releaseが現Schemaで安全に動作できる？
        |    |
        |    +-- YES --> Application Rollback
        |    |           DB / Schemaは戻さない
        |    |
        |    +-- NO --> Rollbackせず原因調査
        |                安全確認まで書込み停止を維持
        |
        +-- NO
             |
             v
        DB状態は既知で、Dataを失わずForward修正できる？
             |
             +-- YES --> Forward修正
             |           適用済みMigrationは変更しない
             |           新しいforward Migration / Application修正で整合させる
             |
             +-- NO
                  |
                  v
             現行の削除台帳と復元候補を確認し、
             §7の条件をすべて満たす？
                  |
                  +-- NO / 不明 --> 停止継続
                  |
                  +-- YES --> Backup Restore
                               control-plane-recovery.mdへ移る
```

## 3. 非互換Migration前のBackup Gate

現行のStaging DeployはControl Plane Migrationを`expand-compatible`と宣言したReleaseだけ受け付ける。非互換Migrationを含むReleaseはpreflight／Deployで停止し、Migration適用やApplication切替へ進めない。この拒否はFail Closedの境界であり、Backupが存在するだけで非互換Migrationを許可するものではない。

将来、非互換Migrationを許可するDeploy経路を設ける場合は、Migration適用より前に次をすべて検証できるBackup世代が必要となる。未成立または判定不能ならDeployを停止する。

- DB SnapshotとArtifact Payloadが同じ整合点の一世代に含まれる。
- Backup Generationが`SUCCEEDED`で、Integrity／Verificationを通過し、Restore Candidateとして成立している。
- DB Snapshot、Artifact Payload、Checksum、削除記録が揃い、Synthetic世代ではない。
- Generation ID、対象Release、Migration名／Versionを安全なEvidenceに記録できる。
- Backup失敗時も直近の成功世代を保持する。

この条件は非互換Migrationの適用前Gateであり、障害発生後のRestore判断とは別である。Restoreを選ぶ場合は、入口判断を終えてから[Control Plane Backup復旧Runbook](../backup/control-plane-recovery.md)へ進む。

## 4. 判断1: DB / Migration状態を確認できるか

次が確認できる場合だけ「確認可能」とする。

- Migration treeと適用Versionを確認できる
- Failed / Pending Migrationの有無を確認できる
- 適用済みMigrationのChecksumに予期しない差異がない
- DBの変更状態をRead-onlyに確認できる
- DBとApplicationの対象Releaseを識別できる

次のいずれかでは **停止継続** とする。

- Migrationの途中まで適用された可能性があるが範囲が不明
- DB状態が確認できない

  元のDBを失った場合も、移行履歴と実際の変更状態を確認できるまで停止を続ける。復元用の暗号化したProject一覧と現行の削除台帳は、移行履歴の代わりには使えない。
- Migration履歴と実Schemaの対応が不明
- 未完了のMigration履歴がある
- 適用済みMigrationのChecksum不一致
- どのReleaseがDBへ書き込んだか確認できない

DBのReset、移行履歴の手動修正、適用済みMigration SQLの書き換えは禁止する。

## 5. 判断2: Application / Schema互換性

Application Rollbackは「前Versionだから安全」という理由では実行しない。
本Runbookが保証するRollback先は直前の検証済みRelease Candidateだけであり、任意Version間の無停止Downgradeは保証しない。

直前の検証済みReleaseへRollbackできるのは、現在SchemaがそのReleaseと互換であることを確認できる場合だけとする。

代表例:

- Expand Migrationだけが適用済みで、旧Applicationも新Schemaを読み書きできる
- 新ApplicationのBuild / 起動 / Healthだけが失敗し、DBのData Modelは直前Releaseと互換

この場合は **ApplicationだけRollback** し、適用済みforward Schemaを逆Migrationしない。

現在Schemaと直前Releaseの互換性が不明、または非互換なら旧Applicationを起動しない。

## 6. 判断3: Forward修正を選べる条件

次をすべて満たす場合だけForward修正を選ぶ。

- DB / Migration状態が既知
- 現在のDataを保持したまま修正できる
- 適用済みMigrationを編集・削除・Resetしない
- 新しいforward MigrationまたはApplication修正で整合状態へ到達できる
- 修正中も新規Executionと外部書込みを安全に停止できる
- 修正後にMigration status、Health、状態照合を再実行できる

Forward修正の途中で状態が不明になった場合は停止継続へ戻る。

## 7. 判断4: Backup Restoreを選ぶ条件

運用担当者は、次をすべて満たす場合だけ手動復元を選ぶ。`backup-gate` の結果だけでは現行の削除台帳や保存後の削除状況を判定できない。

- DB / ArtifactをBackup整合点まで戻す必要がある
- AWOP-10-03のRestore Candidate検証を通過したBackup世代がある
- 対象環境の暗号化済み成功世代に、同じ整合点のDB Snapshot、Artifact Payload、Checksum、削除記録が揃っている
- 同じインスタンスのS3の現行削除台帳と照合でき、保存後も含めてProjectの削除に未確定分がない
- [RPOの確認](../backup/control-plane-recovery.md#復元候補のrpo確認)で失われ得る時間幅を算出し、本番の目標（最大12時間）と照らして、失われる変更の影響を許容できると判断した
- 元環境の書き込み停止を維持し、別の空DBと新しい隔離Volumeへ復元できる
- Application Rollbackだけ、またはForward修正だけでは安全な整合状態へ戻せない

台帳の取得失敗、対象の不一致、削除保留・処理中を含め、条件を確認できなければ **停止継続** とする。保存時の削除記録やProject一覧で現行台帳を代用しない。削除が未確定なら[削除依頼と主DBの照合](../backup/control-plane-recovery.md#rust-版の-project-削除台帳)に戻り、確定後に再判定する。

Backup Restoreを選んだら、本Runbookで個別操作を続けず [Control Plane Backup復旧Runbook](../backup/control-plane-recovery.md) のStep 1から実行する。

## 8. 各分岐の終了条件

Issue連携を利用していた場合は、切り戻し・修正・復元のいずれでも、[DBから独立して保全した送信台帳](../backup/control-plane-recovery.md#改善提案のissue送信台帳)を使う。VPS喪失後や集約前の世代への復元でも、元の提案・操作とIssueの対応、作成・終了の結果を照合できるまで外部送信を停止する。新しい提案IDの発行や送信予約の期限切れだけでは再開を認めない。

### 停止継続

停止継続は失敗ではなく安全状態である。次の判断材料が揃うまで外部書込みを再開しない。

- DB / Migration状態
- Application / Schema互換性
- Restore Candidateの有無とIntegrity
- Forward修正またはRestoreの影響

### Application Rollback

次を確認する。

- 直前の検証済みRelease Candidateへ戻している
- 現Schemaとの互換性を確認している
- Migrationを逆適用していない
- Application HealthとMigration statusが正常
- 未確認の外部操作がない

切り戻し後は、RunnerのCheckpoint、Worktree、Local Git、Remoteの照合がすべて終わるまで、新しいExecutionと外部書き込みを止める。Issueの対応が確認済みでも、照合が一つでも残っていれば作成・終了を再開しない。

### Forward修正

次を確認する。

- 新しいforward変更だけで修正した
- 適用済みMigrationを変更していない
- Data ModelとApplicationが整合している
- Migration statusとHealthが正常
- 外部書込み再開前の状態照合が完了している

### Backup Restore

運用担当者は隔離先で削除済みProjectの除外と存続Projectのデータ・添付の読み取りを確認する。復元世代の更新、旧実行の拒否、Webへの再ログイン、同じRunner IDでの再認証、手元とRemoteの照合を含む[再開Gate](../backup/control-plane-recovery.md#4-再開gate)をすべて確認し、運用担当者が新しいExecutionを許可できると判断した時刻を `resume_ready_at` とする。旧実行は再開せず、新しいExecutionだけを許可する。

## 9. Evidence

判断時に次を記録する。

- 対象Release / Commit
- 現在のMigration Version
- DB / Migration状態を確認できたか
- 直前ReleaseとのSchema互換性
- 判断者、判断時刻、選択した分岐、未確認事項と次の確認担当者
- 分岐理由
- Restore検討時はBackup Generation ID、整合点と障害時刻、RPO判定、現行台帳の照合結果、隔離可否
- Forward修正を選ぶ場合は新しいMigration / 修正の識別子
- 再開Gateの結果

Secret、Credential、接続URL、Raw Log、絶対Pathは記録しない。
