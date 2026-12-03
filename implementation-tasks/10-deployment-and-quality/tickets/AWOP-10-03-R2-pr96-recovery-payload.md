# AWOP-10-03-R2: PR #96 Backup Payload整合検査と手動Restore

- 状態：DONE
- 優先度：P0
- 見積もり：5人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[10 DeploymentとQuality](../../../requirements/10-deployment-and-quality.md) §17.1、§18.3、[13 Decisions](../../../requirements/13-decisions.md) B-04 Revision 1
- 対応AC：AWOP-10-03のAC-17、20.1共通安全確認
- 親チケット：AWOP-10-03
- 対象Ticket：AWOP-10-03-C0、AWOP-10-03-C1、AWOP-10-03-R1
- 対象PR：#96
- 依存：AWOP-10-03-R1

## Group実行Context

- Canonical Group：`AWOP-10-03`
- Integration target：`main`
- 現main SHA：`2f907c2737f3565bd0a0f4dd368a4c761a52e0c7`
- Group Branch：`coordination/awop-10-03`
- Group Worktree：`/private/tmp/awop-10-03-group`
- Branch owner：Coordinator
- レビュー開始時点のPR Head：`5355a66b587c2431fe3288d04f8a6e0c3f4ca177`
- 先行Capture修正の開始Head：`e74e87ee54f15c76363085f3aeb9bcb4adab83de`
- PR：[#96](https://github.com/ka-akehi/ai-worker-operations-platform/pull/96)

## 目的

Backupの暗号化Payloadと整合検査がDB dump／Artifact bodyの実体に結び付き、運用者の明示操作による世代Restoreで削除記録を先に再適用してから実体を復元する状態にする。

## レビュー指摘と仕様突合

- 要件18.3とB-04はDBとArtifactをBackupから復旧し、本番公開前に運用者が手動で復元Testを行うことを要求する。
- PR #96は暗号化対象をID、Checksum、Manifest、削除記録などのMetadataだけに限定し、`verifyBackupIntegrity()`は観測側が渡したChecksum文字列を比較するだけで、DB／Artifact bodyを復元しない。
- PR #96の手動Restoreは削除Recordを実行してMetadata manifestを`provideArtifact()`へ渡すだけで、DB restoreやArtifact bodyの提供がない。

## Write Scope

- `src/control-server/backup/backup-generation.ts`（Payload serialize／encrypt／decrypt境界の最小変更だけ）
- `src/control-server/backup/backup-retention.ts`
- `src/control-server/backup/backup-restore.ts`（必要な手動Restore Portの新規Module）
- `tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts`
- `tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-03-R2/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

AWOP-10-03-R1のSchema／Migration、Artifact Repository／Lifecycle／Audit、Restore世代の失効、外部S3／IAM／Credential／Upload、Keychain／KMS、公開API、UI、package設定、tsconfig、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。個別Artifact復元や自動復元を追加せず、同じBackup世代全体の手動Restoreだけを扱う。追加Pathが必要な場合は実装を広げず、必要最小Pathと理由を`partial` ReportでCoordinatorへ返す。

## 対象

- [ ] 暗号化PayloadへDB dumpとArtifact body（またはChecksum拘束済みの復元可能なobject reference）を含め、復号後の実体を取得できるようにする
- [ ] DB dump／Artifact bodyの保存バイトをSHA-256で再計算し、Metadataだけの自己申告や改ざんを`INTEGRITY_FAILED`として拒否する
- [ ] 運用者の明示操作だけを受け付け、DB restoreを実行した後、削除記録をArtifact提供より先に再適用して実体bodyを提供する
- [ ] DB restoreまたは削除記録再適用が失敗した場合に後続Artifact提供を行わず、部分復元を成功扱いにしない
- [ ] C0／C1の保持3世代・4世代目削除・失敗時保持・外部書込み承認境界を維持する

## 対象外

- Backup Capture源の実装（AWOP-10-03-R1）
- Restore後の新世代発行、Session／Credential／Command／Result失効（AWOP-10-04）
- 個別Artifact復元、User向け復元、自動復元、復元UI
- 外部S3／IAM／Credential／Upload、実際の外部Resource操作

## 受け入れ条件

- [ ] 復号したPayloadにDB dumpと各Artifact bodyの実体があり、Metadataだけを暗号化したPayloadではない
- [ ] DB dumpまたはArtifact bodyを一byte変更すると整合検査が失敗し、保存Checksumと実体の不一致を検出する
- [ ] Manual RestoreのDB／Artifact Portを使う局所E2Eで、DB restore、削除Record再適用、Artifact body提供の順序と実体bytesを確認できる
- [ ] operator明示フラグなしのRestore、Project／generation不一致、欠落body、破損Payloadは安全に拒否し、Artifact提供の副作用を残さない
- [ ] 変更がWrite Scope内で、C1 Unit／Integration、Typecheck、ESLint、`git diff --check`が成功する

## 検証

- [ ] 実体bytesの暗号化／復号とPayload checksum Unit Test
- [ ] DB／Artifact body改ざん・欠落・Checksum mismatchの否定Test
- [ ] DB restore→削除記録→Artifact body提供の手動Restore Integration Test
- [ ] 非Manual、失敗時部分復元、外部承認境界の否定Test
- [ ] 変更対象Typecheck、ESLint
- [ ] `git diff --check`

## 実装メモ

Restore Portは運用者操作とProject／Restore generation境界を受け取り、削除記録を先に適用する順序を固定する。外部Backup先を直接呼ばず、ローカルの暗号化Payload／durable object readerで検証できる範囲に限定する。
