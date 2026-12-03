# AWOP-09-06-R2: PR #93 Project-scoped Runner Owner許可とAudit接続

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/09-interface-and-artifacts.md` 15.4、16.4、`requirements/10-deployment-and-quality.md` 18.1
- 対応AC：親AWOP-09-06のRunner Owner許可、Policy Version、Credential非記録
- 親チケット：AWOP-09-06
- 依存：AWOP-09-06-C0、AWOP-09-06-C1、AWOP-09-06-R1、PR #93レビュー指摘

## 目的

Runner OwnerのProvider Account利用許可をProjectに結び付け、許可変更・Policy Snapshot・失効停止のAuditを、呼出し側が所有する同一DB Transactionへ原子的に接続する。Project境界を越えた許可再利用と、Auditだけ／状態変更だけの部分成功を許さない。

## Write Scope

- `src/control-server/provider-permission.ts`
- `src/control-server/persistence/provider-permission-repository.ts`
- `src/control-server/persistence/provider-permission/execution-policy-snapshot-repository.ts`
- `src/control-server/audit/audit-event-contract.ts`
- `src/control-server/persistence/audit-event-store.ts`
- `prisma/schema.prisma`
- `prisma/migrations/00000000000025_awop_09_06_project_scoped_owner_permission_audit/`
- `tests/unit/awop-09-06-project-scoped-owner-audit.test.ts`
- `tests/integration/awop-09-06-project-scoped-owner-audit.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-06-R2/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/**`、Task／Execution／Leaseの実行制御、Runner Transport、Secret Scanner、Ticket状態、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。R3が利用する必要がある最小のServer-facing契約を追加する場合は、既存のControl Server Port／Audit Portの責務内に閉じ、Local Runnerの実装を取り込まない。Provider AccountのToken、Credential、Raw contextはテスト・Audit metadata・結果へ出さない。

## Coordinator開始ゲート

- C0／C1／R1の受入、Migration 24の修正後CI、Action Matrix §3を確認済み。
- R3とはControl Server／Local RunnerでWrite Scopeが分離される。R2のTransaction-bound契約をR3が参照する必要があるため、R2を先に受入してからR3をREADY／Dispatchする。
- 既存のProject Provider PermissionがProject IDを必須としている形を基準にし、Runner Owner許可だけがProject外で再利用される後方互換経路を残さない。

## 対象

- [x] Runner Owner許可Record、Canonical key、Read／Authorize／Revoke、Policy評価、Policy Snapshotの全てで`projectId`を必須化し、Project Aの同意がProject Bを認可しない。既存のRepository Runner bindingを参照する経路がある場合は、実行時のProject／Repository／Runner bindingと一致することも検証する。
- [x] `version`／期待値ガードをProject-scoped keyに対して維持し、Migration後の一意制約・Index・既存Recordの扱いがProject分離を破らない。曖昧な既存Recordを別Projectへ黙って付け替えない。
- [x] Project Admin許可とRunner Owner許可の二重許可、およびPolicy Versionを同じProject／Executionへ固定して、許可の組み合わせと失効再評価がProject境界を含めて決定される。
- [x] Runner Ownerのauthorize／revoke、Policy Snapshot capture、失効時の`STOP_WAITING`記録に、既存`ProviderPermissionAuditAppendPort`を実際に呼び出す。Auditはcaller-owned Transactionへ追加し、Mutation／Snapshot／Auditのいずれかが失敗したら全体をRollbackする。Nested transactionやAudit単独Commitを作らない。
- [x] Audit event／safe metadataはProject、Provider、Account、Action、Policy Version、Execution等の不透明な識別子に限定し、Token、Credential、環境値、body、Raw contextを保存・返却しない。未定義の自由文字列や既存契約を迂回する別Audit経路を追加しない。

## 対象外

- Local RunnerのAI CLI Gate、Provider envelope、Execution Queue scope、Process停止、Lease／Claim／Reservationの実行経路（R3）
- Provider認証情報の保存、Secret Scanner、Artifact、外部Vault、Production credential
- 既存Migration履歴の書換え、無関係なSchema／Repositoryの整理

## 受け入れ条件

- [x] Project Aで許可したRunner Owner／Provider AccountをProject Bの同一Runnerが利用できず、Project Bで別途許可した組み合わせだけが認可される。Read、Authorize、Revoke、Snapshot、Policy再評価の全経路で同じ境界を確認できる。
- [x] authorize／revoke、Snapshot／失効停止とAudit追記が同一caller-owned Transactionで原子的に成功またはRollbackする。Audit append失敗、version conflict、Project不一致で許可状態だけが残らない。
- [x] Policy Versionと失効理由をAuditへ記録でき、古いSnapshotのExecutionを再利用しない。R3はこの契約を使って実行中の永続状態遷移を行う。
- [x] DB IntegrationでProject A／B分離、Version guard、Audit atomicity、Migration／Generated Clientを専用`awop_test`へ検証し、Token／Credentialの列・値・Audit metadata混入がない。

## 検証

- [x] Unit: Project-scoped Owner PermissionのCanonical parse／key／evaluation、二重許可、version conflict、Snapshot／Audit metadataのdeny系。
- [x] Integration: 専用`awop_test`でMigration 25、Project A→B isolation、authorize／revoke／snapshot／STOP_WAITINGのAudit同一Transaction、Audit失敗時Rollback、Policy Versionを確認する（非Skip）。
- [x] `npm run prisma:generate`相当のGenerated Client確認、対象Typecheck／Lint、`git diff --check`。Repository全体Full CheckはIntegration Gate／PR CIへ委譲する。

## 実装メモ

既存の`AuditEventStore.appendProviderPermission(transaction, input)`はcaller-owned Transactionを要求するため、Repositoryが内部で別Transactionを開始しない。既存Event kind／subject kindの範囲で表現できない場合だけ、Provider Permissionのauthorize／revoke／Snapshot／STOP_WAITINGを表す最小の有限値を契約へ追加する。Audit appendの呼出し有無だけをMockで確認せず、DBのCommit／Rollback後に状態とAudit行を突合する。
