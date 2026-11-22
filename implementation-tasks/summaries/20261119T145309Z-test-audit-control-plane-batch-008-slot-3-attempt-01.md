# test-audit-control-plane-batch-008 実行Summary

- Task: test-audit-control-plane-batch-008
- Worker: slot-3
- Attempt: 14ab49f5-225e-4f94-a5f7-8ffe432393fc
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T14:53:09.297Z

## 実行結果

静的調査による分類: テスト宣言12件、実行時登録12件。主分類 A=9、D=3、B=C=E=F=U=0。Dの3件にも重要なDB境界としての価値がある。テスト実行・外部接続・ファイル変更は行っていない。基準コミットは依頼で指定された926772ffe2e8b13644de942190671860012db6c7であり、現在のHEADは独立に検証していない。

## 変更Path

- なし

## 検証

- 静的調査のみ: 対象3ファイル、CI workflow・DB gate actions・package scripts・関連requirementsを確認。テスト未実行、HEAD未検証。

## Findings

- 報告（未検証）: 集計単位: node:testのtest宣言1件を実行時1ケースとして数える。登録を増やすループやデータ駆動登録は3ファイルにない。テスト内部の反復は追加ケースではない。以下の分類はテスト全体の主分類であり、各assertionの削除可否を個別に決めたものではない。
- 報告（未検証）: CI: .github/workflows/ci.yml:33-39 は通常checkでRUN_DATABASE_INTEGRATION=0、package.json:45-52 はDB gate対象を除外した通常テストを実行する。PRのcritical_database_gatesは同workflow:41-85でownershipとproject creationを明示実行し、.github/actions/run-database-gate/action.yml:31-35,79-97はopt-inとTAP検証を設定する。ownershipはworkflow_dispatchのfoundation gateにも含まれる（.github/actions/run-foundation-database-gates/action.yml:19-23）。CIの成功自体は未検証。
- 報告（未検証）: Request DBファイルは通常実行でopt-inが0のためskipされ、PRおよびworkflow_dispatchの明示DB gate一覧にも対象ファイルはない（.github/workflows/ci.yml:75-96,143-151,189-199、.github/actions/run-foundation-database-gates/action.yml、run-workflow-database-gates/action.yml、run-product-database-gates/action.yml）。tests/integration/awop-03-01-request-api/fixtures.ts:528-552,609-613はopt-inと専用DB URLを条件とする。したがって3件は現行CIではDだが、適切な環境で個別に実行可能であり、アサーションが無意味という意味ではない。
- 報告（未検証）: tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:570 — A — forward migration canonicalizes legacy identities before installing the active unique index。旧識別子9種類の変換・ACTIVE維持、既存所有との競合拒否と情報非露出、index存在を同一migration replay内で検証。HTTPS通常/既定443/8443、SSH既定22/2222、git+ssh既定22/2223、git通常/9419の9入力は内部反復であり9テストではない。migration互換とサービス全体の所有権は requirements/02-project-access.md:42 に関連する。
- 報告（未検証）: tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:664 — A — Project creation registers its Repository Audit atomically and rolls back on Audit failure。成功時のProject・membership・map・repository・登録Auditと、repository Audit注入失敗時の全関連行およびAuditのロールバックを実DBで検証する。
- 報告（未検証）: tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:792 — A — serializable registration enforces service-wide identity ownership and alias canonicalization。異なるProjectのHTTPS/SSH同一identity並行登録で成功1件・拒否1件、情報非露出、DBのACTIVE行1件と拒否Audit、異なるfork、partial unique indexを確認する。requirements/02-project-access.md:42-44に直接対応。
- 報告（未検証）: tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:909 — A — unregister fails closed for active Task and Runner Binding, then preserves disabled history on re-register。TaskとRunner Bindingが両方有効な状態で拒否し、両方解消後に無効化・同一identity再登録・履歴とAudit列を検証する。個々の障害条件が独立して拒否されるかはこのケースだけでは証明されない。requirements/02-project-access.md:46に関連。
- 報告（未検証）: tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:1036 — A — stale register and unregister keep generation rejection codes and append scoped audits。restore generation更新後の旧generation登録・解除双方を拒否し、データ不変・Project別拒否Audit・機微情報非露出を確認する。
- 報告（未検証）: tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:1152 — A — forward migration aborts without partial writes when legacy identities collide。異なる旧形式が同じcanonical identityへ衝突するとmigrationが失敗し、元の2行が変更されずindexも残ることを確認する。
- 報告（未検証）: tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:1215 — A — settings DELETE performs an audited unregister against PostgreSQL and preserves history。HTTP routeから存在しないIDの404、正常解除200、DB無効化・version・Audit、再DELETEの404と再登録後の履歴2件を確認。認証・認可は注入したdoubleでありproduction認可全体の検証ではない。
- 報告（未検証）: tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:1252 — A — settings POST verifies the remote branch before PostgreSQL registration and audit。内部反復はmissing→422、inaccessible→422、outage→503で、各々DB登録・登録Auditなし。exists→201ではdefault branch・SHA・ACTIVE・Auditを確認。外部GitHub通信はfakeであり実接続ではない。ループは1ケース内の3入力。
- 報告（未検証）: tests/integration/awop-02-10-project-creation-production.test.ts:35 — A — production-shaped Project creation persists Project, Admin Membership, settings, MapRoot, and Audit in one request。POSTの201と応答、作成者、ACTIVE admin、設定の既定値、MapRoot、3 rolesとAudit件数をDBで確認。認証とcreateProject配線は注入されておりproduction composition全体や失敗時のatomicityを単独で証明しない。requirements/02-project-access.md:51,77に関連。
- 報告（未検証）: tests/integration/awop-03-01-request-api/database-integration.test.ts:22 — D（価値面ではA候補）— database Request API, Conversation, and Audit share Project scope。実DBでRequest作成、message sequence、本人read、別ユーザーnull、手動状態設定後のtransitionとwithdraw、withdraw後拒否、Audit action列を確認する。Project間の異なるprojectIdによる隔離はこのテストでは直接検証していない。
- 報告（未検証）: tests/integration/awop-03-01-request-api/database-integration.test.ts:123 — D（価値面ではA候補）— concurrent Requester transitions accept at most one expected Version。同versionの2つの並行transitionに対して成功1件と、もう一方のversion conflictまたはstate transition invalidを検証する。配列[0,1]は並行呼出しの2要素であり独立test登録ではない。
- 報告（未検証）: tests/integration/awop-03-01-request-api/database-integration.test.ts:178 — D（価値面ではA候補）— an Audit append failure rolls back the Request mutation。実Audit append直後に例外を注入し、RequestとAuditの両行が存在しないことを実DBで確認する。
- 報告（未検証）: B/Eと判定するには同じ入力境界・観測結果・故障を検出する特定の代替テストが必要だが、今回その同等性は確認できなかった。Aは重要な実境界・振る舞いを保持すべきという判断で、全リポジトリに他の類似ケースが一切存在しないという証明ではない。Dの3件を削除するより、CI上の実行漏れと必要なDB保証を先に評価すべきである。

## Follow-up

- Request DBの3ケースをCIで実行するか、同じDB境界と故障を検出する代替を特定してから整理する。
