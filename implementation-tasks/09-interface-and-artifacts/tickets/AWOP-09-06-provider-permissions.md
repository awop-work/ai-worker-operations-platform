# AWOP-09-06: ProviderとAdapterの二重許可

- 状態：DONE
- 優先度：P0
- 見積もり：8人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.4
- 対応AC：AC-21
- 依存：AWOP-02-03、AWOP-05-03、AWOP-09-01

## 目的

ProjectとRunner Ownerの双方が許可したProvider AccountだけをAI CLIで利用できるようにする。

## 対象

- [x] Project単位のProviderとAdapter許可を保存する
- [x] Runner Owner単位のProvider Account利用許可をProject単位で保存する
- [x] Policy VersionをExecutionとAuditへ記録する

## 対象外

- Provider認証情報のServer保存
- Providerごとの高度な課金管理

## 受け入れ条件

- [x] どちらか一方の許可がない場合はAI CLIを起動しない
- [x] 実行途中の許可失効をAWOP-13-06のAction Matrixどおりに扱う
- [x] Provider AccountのTokenをAPI、DB、Logへ送信しない

## 検証

- [x] 許可組み合わせの表駆動Test
- [x] 途中失効のIntegration Test
- [x] Credential非記録Test

## 実装メモ

許可は二つの明示的なRecordで表し、複雑なPolicy言語を導入しない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-06-C0](./AWOP-09-06-C0-provider-permission-records.md) | 4 | AWOP-02-03、AWOP-05-03、AWOP-09-01 | DONE |
| [AWOP-09-06-C1](./AWOP-09-06-C1-policy-version-revocation-audit.md) | 4 | C0、AWOP-13-06 Action Matrix | DONE |
| [AWOP-09-06-R1](./AWOP-09-06-R1-pr93-migration-baseline.md) | 0.5 | C1、PR #93 | DONE |
| [AWOP-09-06-R2](./AWOP-09-06-R2-pr93-project-scoped-owner-audit.md) | 5 | C0、C1、R1、PR #93レビュー指摘 | DONE |
| [AWOP-09-06-R3](./AWOP-09-06-R3-pr93-runner-gate-scope-revocation.md) | 5 | C1、AWOP-05-08-I1、PR #93レビュー指摘 | DONE |
| [AWOP-09-06-R4](./AWOP-09-06-R4-pr93-current-main-typecheck.md) | 1 | C0、C1、R1、R2、R3、現行`origin/main`、PR #93 CI失敗 | DONE |
| [AWOP-09-06-R5](./AWOP-09-06-R5-pr93-migration-history-schema-gate.md) | 1 | C0、C1、R1、R2、R3、R4、現行`origin/main`、PR #93再レビュー指摘 | DONE |

2026-09-07〜08、AWOP-09-06-C0／C1を専用Group Branchへ集約し、C0の実DB Integration 3/3、C1のMigration 24・専用 `awop_test` Integration 4/4（非Skip）・Generated Client・対象Validationを確認して両子Ticketを`DONE`へ受入した。親Acceptance Criteriaも二重許可、途中失効、Credential非記録のEvidenceで確認したが、PR #93のUnit Test CIでMigration baseline検証が失敗したため、R1のCI追補完了まで親Ticketを`IN_PROGRESS`へ戻した。

合計8人日。C0でProject／Runner Ownerの二重許可Recordを固定し、C1でPolicy Version、Audit、途中失効をAction Matrixへ接続した。

## Coordinator受入記録（2026-09-08）

- C0／C1のReport、Summary、実差分、依存関係を突合し、両子Ticketが本親のWrite Scopeと責務境界を満たすことを確認した。
- C0の二重許可Record／pre-start拒否と専用DB 3/3、C1のPolicy Version／失効／Audit、Migration 24、専用DB Integration 4/4（非Skip）、Generated Clientを確認した。
- 親Acceptance Criteria、許可組み合わせ・途中失効・Credential非記録のValidationが成立したため、親Ticketを`DONE`へ受け入れた。Repository全体回帰はIntegration Gate／PR CIへ委譲する。

## PR #93 CI追補（2026-09-08）

- PR #93のBuild／Lint／Typecheckは成功したが、Unit Testの`prisma-baseline`でMigration 24の複数行PRIMARY KEY制約が解析不能となった。
- 原因はC1 Migration Scope内のSQL形状であり、外部Blockerではないため、R1を起票して親Ticketを`IN_PROGRESS`へ戻す。R1受入とHead更新後CI成功まで親Acceptanceを保留する。
- R1のMigration修正、Coordinator環境Build、compiled baseline test、`db:validate`、`git diff --check`を確認してR1を`DONE`へ受入した。修正後Headをpushし、PR #93のUnit Testを含む全CI成功を確認するまで親は`IN_PROGRESS`を維持する。
- 修正後Head `fdef6376` のPR #93でBuild／Lint／Typecheck／Unit Testがすべて成功したことを確認した。R1とPR統合Gateが成立したため、親Acceptanceを完了し親Ticketを`DONE`へ戻した。

## PR #93 再レビュー追補（2026-09-08）

PR #93の再レビューで、既存実装に次の要件不成立を確認したため、親Ticketを`IN_PROGRESS`へ戻した。Project AのRunner Owner許可がProject Bへ漏れないProjectスコープ、AI CLIの二重許可を欠く場合の起動前拒否、Runner実行Queueのスコープ分離、実行中失効時のProcess停止とExecution／Lease／Claim／Reservationの永続状態遷移、許可変更・Snapshot・失効停止の同一Transaction内Audit追記が必要である。

- R2はControl Server側のProject-scoped Owner Permission、Policy Snapshot、Audit Port／実Append、Migration、DB Integrationを担当する。
- R3はLocal Runner側の必須Gate、Provider envelopeとExecution Queue scopeの分離、実Runner経路の許可／拒否、失効Monitorと永続状態遷移呼出しを担当する。
- R2とR3はWrite Scopeを分離し、R2受入後にR3を開始する。R4はcurrent main統合後のTest契約追随だけを担当し、R2〜R4と更新後PR CIが成功するまで、親Acceptanceは完了しない。

## PR #93 R4受入追補（2026-09-08）

R4のcurrent main統合、Project Context Fixture修正、局所Validation、変更後PR #93のBuild／Lint／Typecheck／Unit Test全成功を確認し、R4を`DONE`へ受入した。親AWOP-09-06は未完了の親Acceptance Criteriaがあるため`IN_PROGRESS`を維持する。

PR #93再レビューで、既存のexact migration-history／table-definition GateがProvider Permission／Execution Policy SnapshotのMigration 23〜25とProject-scoped制約を検証していないことが判明したため、`AWOP-09-06-R5`を`READY`で追加した。Migration／Schema／製品実装は変更せず、Fresh `awop_test` Gateの期待値と制約Evidenceだけを追随させる。

## PR #93 R5進捗（2026-09-08）

R5のIntegration Gate更新をWorker Reportと実差分で確認した。専用`awop_test`の全forward Migration後に`prisma-table-definitions` 6/6、`prisma-baseline` 4/4、`migration-recovery` 2/2を非Skip・失敗0で確認し、対象ESLint／Typecheck／`git diff --check`も成功している。変更後PR #93 CI確認まではR5と親を`IN_PROGRESS`で保持する。

## Coordinator最終受入記録（2026-09-09）

- C0／C1／R1〜R5のReport、Summary、実差分、依存関係を突合し、全子Ticketが親のWrite Scopeと責務境界を満たして`DONE`であることを確認した。
- 二重許可、Project／Runner Ownerスコープ、起動前拒否、実行中失効と永続状態遷移、Policy Version／Audit、Credential非記録の親Acceptance Evidenceを確認した。
- 専用`awop_test`のMigration／Schema Gate（`prisma-table-definitions` 6/6、`prisma-baseline` 4/4、`migration-recovery` 2/2、すべて非Skip・失敗0）と、PR #93のBuild／Lint／Typecheck／Unit Test各`SUCCESS`、merge commit `2f907c2737f3565bd0a0f4dd368a4c761a52e0c7`を確認した。
- 親の対象、受け入れ条件、検証項目がすべて成立したため、`AWOP-09-06`を`DONE`へ最終受け入れする。
