# AWOP-10-03-R1: PR #96 実データBackup Capture境界

- 状態：DONE
- 優先度：P0
- 見積もり：5人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[10 DeploymentとQuality](../../../requirements/10-deployment-and-quality.md) §17.1、§18.3、[13 Decisions](../../../requirements/13-decisions.md) B-04 Revision 1
- 対応AC：AWOP-10-03のAC-17、20.1共通安全確認
- 親チケット：AWOP-10-03
- 対象Ticket：AWOP-10-03-C0、AWOP-10-03-C1
- 対象PR：#96
- 依存：AWOP-10-03-C0、AWOP-10-03-C1、AWOP-09-08、AWOP-13-07、B-04 Revision 1、B-07

## Group実行Context

- Canonical Group：`AWOP-10-03`
- Integration target：`main`
- 現main SHA：`2f907c2737f3565bd0a0f4dd368a4c761a52e0c7`
- Group Branch：`coordination/awop-10-03`
- Group Worktree：`/private/tmp/awop-10-03-group`
- Branch owner：Coordinator
- レビュー開始時点のPR Head：`5355a66b587c2431fe3288d04f8a6e0c3f4ca177`
- 修正開始時点のHead（現main通常マージ後）：`e74e87ee54f15c76363085f3aeb9bcb4adab83de`
- PR：[#96](https://github.com/ka-akehi/ai-worker-operations-platform/pull/96)

## 目的

Control Serverが同一の整合点で取得したPostgreSQL Snapshot／DB dumpとArtifact Volumeの実体をBackup世代へ束ね、Checksumを呼出し側の自己申告ではなく取得バイトから算出して、実際に復元可能なPayloadを次のRestore処理へ渡せるようにする。

## レビュー指摘と仕様突合

- 要件17.1はDBとArtifactを同じ整合点でBackupし、18.3はDBとArtifactをBackupから復旧できることを要求する。
- B-04 Revision 1はDB／Artifact Volumeを暗号化Storageで扱い、Backupを別鍵で暗号化し、削除記録を復元に含める。Metadataだけの世代はDB／Artifactの復旧を成立させない。
- PR #96の`BackupGenerationInput`はsnapshot／manifestのID・Checksum・Version・Labelだけを受け取り、`prepareBackupGeneration()`は呼出し側が渡したChecksumと整合点を一致させるだけで`SUCCEEDED`にする。実データのCapture境界とバイト由来Checksumがない。

## Write Scope

- `src/control-server/backup/backup-generation.ts`
- `src/control-server/backup/backup-capture.ts`（必要なCapture境界の新規Module）
- `prisma/models/backup.prisma`
- `prisma/schema.prisma`
- `prisma/migrations/00000000000026_awop_10_03_backup_payloads/migration.sql`（本修正専用のForward Migration一件）
- `tests/unit/awop-10-03-c0-backup-generation.test.ts`
- `tests/integration/awop-10-03-c0-backup-generation.test.ts`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-03-R1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

既存Artifact Repository／Lifecycle／Audit／Restore操作、`backup-retention.ts`、C1固有Test、外部S3／IAM／Credential／Upload、Keychain／KMS、公開API、UI、package設定、tsconfig、既存Migration、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。C0のMockはCapturePortの局所Test実装として再利用できるが、呼出し側がMetadata／Checksumを自己申告するだけの経路を残さない。追加Pathが必要な場合は実装を広げず、必要最小Pathと理由を`partial` ReportでCoordinatorへ返す。

## 対象

- [ ] DB dump／SnapshotとArtifact bodyを実際のCapture境界から取得し、同一consistency point・target version・restore generationへ束ねる
- [ ] DB dumpと各Artifact bodyのChecksum・byte sizeをCaptureしたバイトから算出し、入力MetadataのChecksumを信頼しない
- [ ] Capture中にDBまたはArtifactが別整合点へ変化した場合、`SUCCEEDED`世代を作らず失敗または不完全として安全停止する
- [ ] 成功世代にDB dumpとArtifact body（またはChecksumで拘束された復元可能なdurable object reference）を保存し、後続Restoreが実体を読み出せるようにする
- [ ] B-04でBackup対象外のRaw Log、完全Diff、Build Artifact、未加工Session、鍵／CredentialをPayloadへ混入させない
- [ ] 現行のProject scope、削除Artifact除外、削除記録、別鍵暗号化境界を維持する

## 対象外

- 外部S3 Bucket／IAM／Credentialの作成、Data Upload、外部設定変更
- 手動Restoreの実行順序・DB適用・Artifact提供（AWOP-10-03-R2）
- Restore後のSession／Credential／Command／Result失効（AWOP-10-04）
- 個別Artifact復元、User向け復元、自動復元、復元UI

## 受け入れ条件

- [ ] `SUCCEEDED`世代はControl Server所有のCapture境界から取得したDB dumpとArtifact bodyを両方含み、callerが渡したChecksum／Labelの一致だけでは成功しない
- [ ] 保存Checksumが実際のDB dump／Artifact body bytesのSHA-256と一致し、同じ整合点でない組合せ、欠落、Incomplete、Capture中の更新は`SUCCEEDED`にならない
- [ ] 成功世代からDB dumpとArtifact bodyを後続Portが読み出せ、Metadataだけの世代ではないことを局所E2E Testで確認する
- [ ] DB／Artifact bodyのProject scope、Version、restore generation、削除記録の対応が維持される
- [ ] 変更がWrite Scope内で、C0 Unit／DB Integration、Migration／Prisma検証、Typecheck、ESLint、`git diff --check`が成功する

## 検証

- [ ] 実バイトからChecksumを算出するCapture Unit Test
- [ ] DBとArtifactの同一consistency point／target version成功Test
- [ ] DB更新後にArtifactを取得する、またはArtifact更新後にDBを取得する不一致否定Test
- [ ] 成功世代のPayload読み出しとProject／削除境界Test
- [ ] 専用`awop_test`のForward Migration／Backup table確認
- [ ] `npm run db:validate`
- [ ] 変更対象Typecheck、ESLint
- [ ] `git diff --check`

## 実装メモ

実装方式は、PostgreSQL dumpとArtifact Volumeの読み出しを所有する明示的なCapturePortへ閉じ込める。C0のSynthetic／MockはPort契約のTest doubleとして利用するが、本番相当の成功条件は実体bytesまたは同じbytesを返すdurable object referenceを必要とする。外部保存先への接続はB-07の個別承認まで行わない。
