# Rollback / Recovery 判断Runbook

このRunbookは、障害発生後に **停止継続 / Application Rollback / Forward修正 / Backup Restore** のどれへ進むかを決める入口手順である。

Backup Restoreを選んだ後の具体的な復元操作は [Control Plane Backup復旧Runbook](../backup/control-plane-recovery.md) を正本とする。Migrationそのものの検査・失敗状態確認は [Migration・制約・復旧手順](./migration-recovery.md) に従う。

## 1. 最初に行うこと

障害原因の推測より先に、次を停止する。

- 新しいExecution
- Commit / Push / PR作成
- Artifact登録
- Migrationの追加適用
- その他の外部書込み

実行中Taskは安全確認が終わるまで再開しない。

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
             検証済みRestore Candidateがあり、
             Backup整合点までDataを戻すことが復旧要件に合う？
                  |
                  +-- NO --> 停止継続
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

Backup Restoreは、次をすべて満たす場合だけ選ぶ。

- DB / ArtifactをBackup整合点まで戻す必要がある
- AWOP-10-03のRestore Candidate検証を通過したBackup世代がある
- DB Snapshot、Artifact Payload、Checksum、削除記録が同じ世代に揃っている
- 復元によって失われるBackup取得後の変更を許容する復旧判断がある
- Application Rollbackだけ、またはForward修正だけでは安全な整合状態へ戻せない

Restore Candidateがない、Integrity検証が失敗する、復元影響が判断できない場合は **停止継続** とする。

Backup Restoreを選んだら、本Runbookで個別操作を続けず [Control Plane Backup復旧Runbook](../backup/control-plane-recovery.md) のStep 1から実行する。

## 8. 各分岐の終了条件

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

Rollback後も必要なRunner / Worktree / Remote照合が残る場合は、それが終わるまで新Executionを許可しない。

### Forward修正

次を確認する。

- 新しいforward変更だけで修正した
- 適用済みMigrationを変更していない
- Data ModelとApplicationが整合している
- Migration statusとHealthが正常
- 外部書込み再開前の状態照合が完了している

### Backup Restore

[Control Plane Backup復旧Runbook](../backup/control-plane-recovery.md) の再開Gateをすべて満たすまで完了扱いにしない。

## 9. Evidence

判断時に次を記録する。

- 対象Release / Commit
- 現在のMigration Version
- DB / Migration状態を確認できたか
- 直前ReleaseとのSchema互換性
- 選択した分岐
- 分岐理由
- Restoreを選ぶ場合はBackup Generation ID
- Forward修正を選ぶ場合は新しいMigration / 修正の識別子
- 再開Gateの結果

Secret、Credential、接続URL、Raw Log、絶対Pathは記録しない。
