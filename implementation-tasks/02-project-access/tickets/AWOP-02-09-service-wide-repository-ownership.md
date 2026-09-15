# AWOP-02-09: Service-wide Repository Ownership

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/02-project-access.md` 4.1、4.5、`requirements/10-deployment-and-quality.md` 18.1、18.2、`requirements/13-decisions.md` 21.1 A-25
- 対応AC：AC-23、20.1
- 依存：AWOP-13-20、AWOP-02-02、AWOP-02-07
- 所有Repository：`awop-control-plane`

## 目的

Canonical Repository Identityをサービス全体で一つのProjectへだけ所属させ、同時登録、Aliasによる回避、移動中の二重所有、拒否時のProject情報漏洩を防ぐ。

## Write Scope

- `src/control-server/persistence/repository-ownership/`
- `src/control-server/persistence/project-repository.ts`
- `src/control-server/audit/`
- `prisma/models/`
- `prisma/migrations/00000000000032_awop_02_09_repository_ownership/`
- `tests/unit/control-server/repository-ownership/`
- `tests/integration/awop-02-09-repository-ownership/`
- `tests/integration/awop-02-02-persistence-contract.test.ts`（新規Migration／active ownership index assertionの更新だけ）

実装時はこのRepository相対Pathの範囲だけを変更する。既存Migrationの書換え、Web画面、Local Runner、別RepositoryのSourceは対象外とする。

## 対象

- [x] Branch、表示名、SSH／HTTPS aliasを吸収するCanonical Identityの正規化と、同一Identityを複数Projectへ登録できないService-wide ownershipを実装する
- [x] Registration TransactionとACTIVE行のDatabase Partial Unique制約を接続し、同時登録の勝者を一件にする
- [x] 競合拒否が他ProjectのID、名前、Member、Task、登録者を返さず、安定した理由Codeを返すことを確認する
- [x] 実行中Task、Claim、Lease、Change Reservation、Runner Binding、未確認の外部Git操作が残るRepositoryの直接移動を拒否し、unregister後のregisterだけを許可する
- [x] 登録、拒否、unregister、再登録をProject越境のSecretやRaw Dataを含まないAuditへ接続する

## 対象外

- Project公平なQueue Admission、Scheduler、予約容量の実装（AWOP-06-09で扱う）
- Web画面、Project Roleの新設、Repository Clone、Git Credential、Local Path、WorktreeのServer保存
- 既存Migrationの修正、外部Git操作の実行、外部サービスへの接続

## 受け入れ条件

- [x] 同じCanonical Identityの同時登録は一つだけ成功し、敗者は他Projectの情報を含まない安定した拒否を受け取る
- [x] Base Branch、表示名、SSH／HTTPS aliasを変更した登録でも、同じIdentityとして重複を拒否する
- [x] 異なるCanonical IdentityのForkは同じProjectまたは別Projectへ独立したRepositoryとして登録でき、同じProjectに属する場合だけRepository横断のConflict、依存、FIFO、Change Reservation判定の対象になる
- [x] Active Repositoryを直接別Projectへ再割当できず、Task等の安全条件を満たした監査済みunregister後のregisterだけが成立する
- [x] 無効化済み履歴を壊さずに再登録でき、Project ScopeとRunner Bindingの複合参照を破らない
- [x] 失敗TransactionではRepository、Audit、関連所有状態の部分Commitが残らない

## 検証

- [x] CanonicalizationとProject ScopeのUnit Test
- [x] Database制約を含む同時登録、Alias衝突、同一／別ProjectのFork、unregister／registerのIntegration Test
- [x] Task／Claim／Lease／Reservation／Binding／未確認Git操作を残した移動拒否の否定Test
- [x] 拒否応答・Auditの非開示、Transaction rollback、既存Record保持のTest
- [x] `git diff --check`とControl Serverの局所Validation

## 実装メモ

Canonical IdentityのACTIVE行にPartial Unique制約を置き、無効化済みRecordは監査履歴として保持する。Database制約を最終Fenceとし、制約違反の詳細を利用者へ返さない。ProductionのQueue上限やRunner timingはこのTicketで決めない。

## PR #15レビューFollow-up（AWOP-02-09-R1）

PR #15の既存Identity移行、Project作成時の登録Audit、必須CI接続の修正は[AWOP-02-09-R1](./AWOP-02-09-R1-pr15-identity-migration-audit-ci.md)で追跡し、受け入れた。依存するAWOP-13-20、AWOP-02-02、AWOP-02-07と親の全受け入れ条件を確認した。PR #15はMerge済みで、最終Head `c4f6f36551596a95c0e69a69e0454f0ffabeb2a9`のControl Plane CI Run [34793971279](https://github.com/awop-work/awop-control-plane/actions/runs/34793971279)ではMigration、Schema／Migration contract、必須の非Skip PostgreSQL Integration、Typecheck、ESLintを含む全Jobが成功したため、本Ticketを受け入れた。
