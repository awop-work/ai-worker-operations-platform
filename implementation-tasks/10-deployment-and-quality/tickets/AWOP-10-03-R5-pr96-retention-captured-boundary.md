# AWOP-10-03-R5: PR #96 RetentionのCAPTURED境界修正

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[10 DeploymentとQuality](../../../requirements/10-deployment-and-quality.md) §17.1、§18.3、[13 Decisions](../../../requirements/13-decisions.md) B-04 Revision 1
- 対応AC：AWOP-10-03のAC-17、20.1共通安全確認
- 親チケット：AWOP-10-03
- 対象Ticket：AWOP-10-03-C0、AWOP-10-03-C1、AWOP-10-03-R1、AWOP-10-03-R2、AWOP-10-03-R4
- 対象PR：#96
- 依存：AWOP-10-03-C0、AWOP-10-03-C1、AWOP-10-03-R1、AWOP-10-03-R2、AWOP-10-03-R3、AWOP-10-03-R4、AWOP-09-08、AWOP-13-07、B-04 Revision 1、B-07 Revision 1

## Group実行Context

- Canonical Group：`AWOP-10-03`
- Integration target：`main`
- 現main SHA（確認時点）：`8a05072e81f52d9cea193b9c086bfdd3c9a38ae8`
- Group Branch：`coordination/awop-10-03`
- Group Worktree：`/private/tmp/awop-10-03-group`
- Branch owner：Coordinator
- レビュー対象PR Head：`035ec80698d98633f5ff1a9f298388fc44bd1b43`
- レビューコメント：`5146231818`
- PR：[#96](https://github.com/ka-akehi/ai-worker-operations-platform/pull/96)

## 目的

実際にCaptureされた復元可能なBackupだけを成功世代としてRetention／Restore候補へ扱う。`LEGACY_SYNTHETIC`のin-memory fixtureが4世代目の成功として数えられ、永続化済みの実Backupを削除する経路を閉じる。

## レビュー指摘と仕様突合

- レビューコメント`5146231818`は、`prepareBackupGeneration()`のplain／synthetic入力が`captureBoundary: "LEGACY_SYNTHETIC"`の`PreparedBackupGeneration`を作り、`isCapturedPayloadConsistent()`の早期成功と`isBackupRestoreCandidate()`の判定を通過し得る点を指摘している。
- `backup-retention.ts`の`isSuccessfulGeneration()`は`SUCCEEDED`、`PASSED`、`isBackupRestoreCandidate()`だけで世代を数えるため、CAPTURED payloadを持たないsynthetic G4がG1〜G3に加わると、B-04の4世代目成功条件を満たさないままG1を削除候補にできる。
- 要件§17.1とB-04 Revision 1は、DB／Artifactの同一整合点から得た直近3回の成功世代を保持し、4世代目の**成功**後だけ最古を削除することを要求する。§18.3はBackupからDBとArtifactを復元可能であることを要求する。復元不能なsynthetic世代は成功世代へ含められない。
- R1〜R4で確定したCapture provenance、実bytes Payload、Fresh DB Gate、body-inclusive external Data Scopeは解消済みであり、本TicketはRetention／restore-candidate境界だけを補正する。

判定：`required-fix`。現行の要件／Decision／親ACに直接反し、実Backupの削除という安全上の不備を生むため、PR #96の正式Follow-upとして修正する。

## Write Scope

- `src/control-server/backup/backup-generation.ts`
- `src/control-server/backup/backup-retention.ts`
- `tests/unit/awop-10-03-c0-backup-generation.test.ts`
- `tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts`
- `tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-03-R5/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

`backup-capture.ts`、`backup-restore.ts`、Prisma Schema／Migration、Artifact Repository／Lifecycle／Audit、外部S3／IAM／Credential／Upload、公開API、UI、package設定、tsconfig、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。R1〜R4で確定したCapture／Payload／Migration／Data Scope契約を維持する。Synthetic helperを残す場合もTest-localまたは明示的な非永続化fixtureに閉じ、productionのRetention／Restore成功世代型へ流入させない。追加Pathが必要なら実装を広げず`partial` ReportでCoordinatorへ返す。

## 対象

- [x] `isBackupRestoreCandidate()`が`captureBoundary === "CAPTURED"`と実Payload整合を必須化し、`LEGACY_SYNTHETIC`をfalseにする
- [x] Retentionの成功世代判定とRestore候補列挙がCAPTUREDの復元可能世代だけを対象にし、既存の永続化済み`BackupGenerationRecord`の読出し／削除を壊さない
- [x] plain／synthetic世代が`SUCCEEDED`／`PASSED`相当でもRetentionの成功世代へ数えられず、実Backupの削除候補を生成しない回帰を追加する
- [x] 既存の実Capture provenance、DB／Artifact bodyのChecksum、暗号化Payload、DB→削除記録→Artifact bodyのRestore順序、body-inclusive Data Scopeを維持する

## 対象外

- Capture Port、同一整合点アルゴリズム、Payload schema／Migration、外部Data Scope、Manual Restore手順の再設計
- 外部Service接続、契約、Resource作成、Data Upload、Credential発行
- Repository-wide Full Check（最終SnapshotのPR CIへ委譲）

## 受け入れ条件

- [x] `LEGACY_SYNTHETIC`またはcapture boundary欠落の世代は、`SUCCEEDED`／`PASSED`のmetadataを持っていても`isBackupRestoreCandidate()`がfalseになる
- [x] 実`CAPTURED`でDB／Artifactの実PayloadとChecksumが整合する世代は、従来どおりRestore候補およびRetention対象になる
- [x] 実CAPTURED G1／G2／G3とplain／synthetic G4を`runDailyBackupRetention()`へ渡す回帰で、G4は成功世代に数えられず、G1は削除されない（削除候補なし）
- [x] Persisted `BackupGenerationRecord`のRetention／Restore候補列挙と既存4世代目削除、失敗時保持のTestが維持される
- [x] R1〜R4のprovenance／実bytes Payload／Fresh DB／external Data Scope契約を弱める変更がない
- [x] Write Scope内で対象Unit／DB Integration、TypeScript、対象ESLint、`git diff --check`が成功する

## 検証

- [x] C0 generation Unit（synthetic candidate false、実CAPTURED candidate true、persisted round-trip）
- [x] C1 retention Unit（synthetic G4除外、G1削除なし、既存の4成功世代削除と失敗保持）
- [x] C1 retention／integrity Integration（非Skip・失敗0。専用DBが必要な場合は既存承認済みlocal fixtureに限定）
- [x] 変更対象TypeScript、対象ESLint
- [x] `git diff --check`

## 実装メモ

Retentionの「成功」は、単なるstatus／verification metadataではなく、DBとArtifactを同じ整合点で取得し、実bytesから検証できるCAPTURED Payloadを持つ世代に限定する。`isCapturedPayloadConsistent()`のsynthetic向け早期成功を残す場合でも、Restore／Retentionの公開判定で必ずCAPTURED境界を先に確認する。4世代目削除は新しい世代が永続化可能な実成功である場合だけ発生し、作成callbackがsyntheticまたは不完全な世代を返した場合は失敗保持の経路へ戻す。外部S3／IAM／Uploadは実行しない。

## Coordinator受入記録（2026-09-09）

attempt-03のReport／Summary、Group差分、要件§17.1／§18.3およびB-04 Revision 1を照合した。`isBackupRestoreCandidate()`の`CAPTURED`境界と実Payload整合ゲート、synthetic G4を成功世代および削除候補から除外するUnit／Integration回帰、既存のPersisted candidate／4成功世代削除／失敗保持を確認した。C0／C1 Unit 22/22、C1 Integration 4/4、TypeScript、対象ESLint、`git diff --check`は成功し、Write Scope外のProduct変更および外部S3／IAM／Uploadはない。AWOP-10-03-R5を受入可能と判定する。Repository-wide Full Checkは最終SnapshotのPR CIへ委譲する。
