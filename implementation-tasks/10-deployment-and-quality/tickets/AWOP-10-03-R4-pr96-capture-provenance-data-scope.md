# AWOP-10-03-R4: PR #96 Capture provenanceと外部Data Scopeの修正

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up
- 対応要件：[10 DeploymentとQuality](../../../requirements/10-deployment-and-quality.md) §17.1、§18.3、[13 Decisions](../../../requirements/13-decisions.md) B-04 Revision 1、B-07 Revision 1
- 対応AC：AWOP-10-03のAC-17、20.1共通安全確認
- 親チケット：AWOP-10-03
- 対象Ticket：AWOP-10-03-C0、AWOP-10-03-C1、AWOP-10-03-R1、AWOP-10-03-R2
- 対象PR：#96
- 依存：AWOP-10-03-R1、AWOP-10-03-R2、AWOP-10-03-R3、AWOP-09-08、AWOP-13-07、B-04 Revision 1、B-07 Revision 1

## Group実行Context

- Canonical Group：`AWOP-10-03`
- Integration target：`main`
- 現main SHA：`112b709694222152ccfe82639e12470c005b8ec9`
- Group Branch：`coordination/awop-10-03`
- Group Worktree：`/private/tmp/awop-10-03-group`
- Branch owner：Coordinator
- レビュー対象PR Head：`035888ec1d7c40b6777818b2e8deac2f026b8a3a`
- 再レビューコメント：`5139578480`
- PR：[#96](https://github.com/ka-akehi/ai-worker-operations-platform/pull/96)

## 目的

Backup成功世代がControl ServerのCapture境界を通った実データだけから作られ、外部送信承認のData Scopeが暗号化Payloadの実体（DB dump、Artifact body、Manifest、Checksum、削除記録）を正確に表す状態にする。

## レビュー指摘と仕様突合

- 要件§17.1はDBとArtifactを同じ整合点でBackupし、§18.3はDBとArtifactをBackupから復旧できることを要求する。R1でCapturePortと実体Checksumは実装済みだが、Repositoryの`create()`がplain `capture` objectを受け入れ、Port由来であることを証明していない。
- B-04 Revision 1はDB／ArtifactのBackupと別鍵暗号化を定め、B-07 Revision 1と要件§17.1は外部操作ごとに対象Resource、送信Data、費用、副作用の個別承認を要求する。R2でpayload本体を追加した後も、`BACKUP_EXTERNAL_DATA_SCOPE`はmetadata-onlyの値のままである。

## Write Scope

- `src/control-server/backup/backup-generation.ts`
- `src/control-server/backup/backup-capture.ts`（provenance boundaryに必要な最小変更だけ）
- `tests/unit/awop-10-03-c0-backup-generation.test.ts`
- `tests/integration/awop-10-03-c0-backup-generation.test.ts`
- `tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts`
- `tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-03-R4/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

`backup-retention.ts`、`backup-restore.ts`、Prisma Schema／Migration、Artifact Repository／Lifecycle／Audit、Restore世代の失効、外部S3／IAM／Credential／Upload、Keychain／KMS、公開API、UI、package設定、tsconfig、既存Summary、親Ticket、Area README、`EXECUTION_ORDER.md`、`main`は変更しない。R1〜R3で確定したCapture／Payload／Migration契約を維持する。Capture Portから発行される非偽造provenanceまたはproduction-only creation entrypointの方式は既存境界を最小変更で選び、追加Pathが必要なら実装を広げず`partial` ReportでCoordinatorへ返す。

## 対象

- [x] Production persistence入口が`captureBackupData()`を所有する、またはCapture moduleだけが発行できる非偽造provenanceを必須化し、plain objectの`capture`を直接Repositoryへ渡しても`SUCCEEDED`／restore candidateを作れないようにする
- [x] Synthetic／Mock captureは純粋UnitのTest doubleに限定し、DB Integrationは実`BackupCapturePort`経由でRepositoryへ永続化する
- [x] Capture provenance欠落、改ざん、Project／restore generation／target version不一致を安全に拒否し、実体Captureを通った成功世代だけを保存する回帰を追加する
- [x] 外部Data ScopeをDB snapshot payload、Artifact body payload、Manifest、Checksum、削除記録を含むbody-inclusive contractへ変更する
- [x] 旧metadata-only Scopeではbodyを含むPayloadの外部転送準備を拒否し、新Scopeだけが明示承認時に成功する回帰を追加する
- [x] 外部S3／IAM／Credential／UploadやB-07のResource操作は実行しない

## 対象外

- CaptureのDB／Artifact source実装そのもの、同一整合点アルゴリズム、Backup Payload schema／Migrationの追加（R1〜R3を再設計しない）
- Retention、Manual Restore、Restore後の世代失効
- 外部Service接続、契約、Resource作成、Data Upload、外部設定変更
- Repository-wide Full Check（最終SnapshotのPR CIへ委譲）

## 受け入れ条件

- [x] plain object `capture`を直接渡すRepository createが拒否され、restore candidate／`SUCCEEDED`行を作らない
- [x] 実`BackupCapturePort`経由の成功だけが永続化され、DB dump／Artifact bodyのChecksumとPayload読出しが維持される
- [x] provenanceの再利用・改ざん・scope不一致・未Captureを拒否する否定Testがある
- [x] body-inclusive Data Scopeが承認contract、外部転送準備、表示／記録、Testの全境界で一致し、旧metadata-only値を拒否する
- [x] B-04の別鍵暗号化、B-07の宛先／費用／副作用承認、Raw Log／完全Diff／Build Artifact／未加工Session除外を維持する
- [x] Write Scope内で対象Unit／DB Integration、Typecheck、ESLint、`git diff --check`が成功する

## 検証

- [x] Repository入口のplain capture拒否Unit／DB Integration
- [x] 実CapturePort経由の成功世代永続化とPayload読出し
- [x] provenance改ざん／再利用／Project scope不一致の否定Test
- [x] body-inclusive Scopeの承認成功と旧Scope拒否Test
- [x] `npm run db:validate`
- [x] 変更対象Typecheck、ESLint
- [x] `git diff --check`

## 実装メモ

Capture provenanceは暗号鍵、Credential、秘密値、外部Resource情報を含めない。`BACKUP_EXTERNAL_DATA_SCOPE`は有限enumまたは構造化Scopeとして、実際に暗号化して送信する内容と明示承認の対象Dataが一対一になるようにする。B-07承認だけで外部送信を実行せず、既存の個別承認境界を保つ。

## Coordinator補足検証（2026-09-09）

Worker実行環境で未接続だった専用loopback `awop_test` を、既存の承認済み `awop-local-postgres` に限定してCoordinatorが確認した。R4変更後SnapshotでC0／C1 Integration 9件（Migration／同一整合点世代、plain capture拒否、Retention、手動Restore、外部Scope承認）を非Skipで実行し、9 passed／0 failed／0 skippedを確認した。Credential値、接続文字列、実データは記録していない。Reset、外部S3／IAM／Upload、Repository-wide Full Checkは実行していない。

## Coordinator受入判定（2026-09-09）

attempt-03のReport／Summary、Group差分、受け入れ条件および検証結果を突合した。`39d71cb`のCapture module provenance境界、plain capture拒否、改ざん／再利用／scope不一致の否定Test、body-inclusive Data Scopeと旧Scope拒否を確認し、C0／C1 Integration 9/9、Unit 21、TypeScript、対象Lint、`npm run db:validate`、`git diff --check`が成功している。Write Scope外のProduct変更、外部S3／IAM／Upload実行、未解決Blockerはなく、R4を受入可能と判定する。Repository-wide Full Checkは本Ticketの対象外としてIntegration Gate／PR CIへ委譲する。
