# AWOP-02-09: Service-wide Repository Ownership

- 状態：BACKLOG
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
- `prisma/migrations/<new-forward-migration>/`
- `tests/unit/control-server/repository-ownership/`
- `tests/integration/awop-02-09-repository-ownership/`

実装時はこのRepository相対Pathの範囲だけを変更する。既存Migrationの書換え、Web画面、Local Runner、別RepositoryのSourceは対象外とする。

## 対象

- [ ] Branch、表示名、SSH／HTTPS aliasを吸収するCanonical Identityの正規化と、同一Identityを複数Projectへ登録できないService-wide ownershipを実装する
- [ ] Registration TransactionとACTIVE行のDatabase Partial Unique制約を接続し、同時登録の勝者を一件にする
- [ ] 競合拒否が他ProjectのID、名前、Member、Task、登録者を返さず、安定した理由Codeを返すことを確認する
- [ ] 実行中Task、Claim、Lease、Change Reservation、Runner Binding、未確認の外部Git操作が残るRepositoryの直接移動を拒否し、unregister後のregisterだけを許可する
- [ ] 登録、拒否、unregister、再登録をProject越境のSecretやRaw Dataを含まないAuditへ接続する

## 対象外

- Project公平なQueue Admission、Scheduler、予約容量の実装（AWOP-06-09で扱う）
- Web画面、Project Roleの新設、Repository Clone、Git Credential、Local Path、WorktreeのServer保存
- 既存Migrationの修正、外部Git操作の実行、外部サービスへの接続

## 受け入れ条件

- [ ] 同じCanonical Identityの同時登録は一つだけ成功し、敗者は他Projectの情報を含まない安定した拒否を受け取る
- [ ] Base Branch、表示名、SSH／HTTPS aliasを変更した登録でも、同じIdentityとして重複を拒否する
- [ ] 異なるCanonical IdentityのForkは同じProjectまたは別Projectへ独立したRepositoryとして登録でき、同じProjectに属する場合だけRepository横断のConflict、依存、FIFO、Change Reservation判定の対象になる
- [ ] Active Repositoryを直接別Projectへ再割当できず、Task等の安全条件を満たした監査済みunregister後のregisterだけが成立する
- [ ] 無効化済み履歴を壊さずに再登録でき、Project ScopeとRunner Bindingの複合参照を破らない
- [ ] 失敗TransactionではRepository、Audit、関連所有状態の部分Commitが残らない

## 検証

- [ ] CanonicalizationとProject ScopeのUnit Test
- [ ] Database制約を含む同時登録、Alias衝突、同一／別ProjectのFork、unregister／registerのIntegration Test
- [ ] Task／Claim／Lease／Reservation／Binding／未確認Git操作を残した移動拒否の否定Test
- [ ] 拒否応答・Auditの非開示、Transaction rollback、既存Record保持のTest
- [ ] `git diff --check`とControl Serverの局所Validation

## 実装メモ

Canonical IdentityのACTIVE行にPartial Unique制約を置き、無効化済みRecordは監査履歴として保持する。Database制約を最終Fenceとし、制約違反の詳細を利用者へ返さない。ProductionのQueue上限やRunner timingはこのTicketで決めない。
