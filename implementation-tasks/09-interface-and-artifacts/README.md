# 09 Dashboard、内部API、Artifact

- 対応要件：[09 Dashboard、内部API、Artifact](../../requirements/09-interface-and-artifacts.md)
- 実装計画：[IP-09](../../implementation-plan.md)
- 標準工数：115人日

5人日を超えるチケットは親チケットである。着手前に受け入れ条件を変えず、1〜5人日の子チケットへ分割する。

## チケット

| ID | チケット | 人日 | 主な依存 |
| --- | --- | ---: | --- |
| AWOP-09-01 | [BrowserとRunnerの内部API契約](./tickets/AWOP-09-01-internal-api-contracts.md) | 10 | AWOP-01-02、AWOP-02-07 |
| AWOP-09-02 | [Runner Commandの耐久送信と再送](./tickets/AWOP-09-02-durable-runner-commands.md) | 12 | AWOP-01-04、AWOP-05-06 |
| AWOP-09-03 | [Project DashboardとTask画面](./tickets/AWOP-09-03-project-dashboard.md) | 14 | AWOP-03〜AWOP-08のRead Model |
| AWOP-09-04 | [Request、Approval、Gate、設定画面](./tickets/AWOP-09-04-action-screens.md) | 12 | AWOP-02、AWOP-03、AWOP-07 |
| AWOP-09-05 | [Map、Artifact、Evidence画面](./tickets/AWOP-09-05-evidence-screens.md) | 12 | AWOP-04、AWOP-08、AWOP-09-08 |
| AWOP-09-06 | [ProviderとAdapterの二重許可](./tickets/AWOP-09-06-provider-permissions.md) | 8 | AWOP-02-03、AWOP-05-03 |
| AWOP-09-07 | [招待メールAdapterと送信境界](./tickets/AWOP-09-07-invite-mail-adapter.md) | 5 | AWOP-02-05、AWOP-02-06 |
| AWOP-09-08 | [Artifact Storageと手動Preview](./tickets/AWOP-09-08-artifact-storage.md) | 10 | AWOP-01-03、B-04 |
| AWOP-09-09 | [Secret検査、隔離、伏字、再送](./tickets/AWOP-09-09-secret-scanner.md) | 12 | AWOP-05-05、AWOP-09-08 |
| AWOP-09-10 | [Audit Event、検索、認可](./tickets/AWOP-09-10-audit-events.md) | 10 | AWOP-13-07 |
| AWOP-09-11 | [UI状態、基本Accessibility、Error試験](./tickets/AWOP-09-11-ui-quality.md) | 10 | AWOP-09-03〜AWOP-09-05 |
| **合計** |  | **115** |  |

### AWOP-09-08 分割済み子チケット

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-08-C0 | [Artifact Metadata・Storage・Project境界](./tickets/AWOP-09-08-C0-artifact-storage-contract.md) | 5 | AWOP-01-03、AWOP-02-07-D0、B-04 | DONE |
| AWOP-09-08-C1 | [手動Preview・明示共有・Audit結合](./tickets/AWOP-09-08-C1-manual-preview-share.md) | 5 | C0、B-04 | DONE |
| AWOP-09-08-R1 | [PR #89 Secret scan信頼境界](./tickets/AWOP-09-08-R1-pr89-secret-scan-boundary.md) | 3 | C1、AWOP-05-05 | DONE |
| AWOP-09-08-R2 | [PR #89 durable lifecycle・削除再照合](./tickets/AWOP-09-08-R2-pr89-durable-lifecycle-delete-reconcile.md) | 5 | C0、AWOP-09-10-C0、B-04 | DONE |
| AWOP-09-08-R3 | [PR #89 Transaction-bound共有](./tickets/AWOP-09-08-R3-pr89-transaction-bound-share.md) | 2 | R2、AWOP-09-10-C0 | DONE |
| AWOP-09-08-R4 | [PR #89 Migration baseline shape追随](./tickets/AWOP-09-08-R4-pr89-migration-baseline-shape.md) | 1 | R2、R3 | DONE |
| AWOP-09-08-R5 | [PR #89 rollback補償とlifecycle再試行整合](./tickets/AWOP-09-08-R5-pr89-rollback-compensation-lifecycle-retry.md) | 5 | R2、R3、R4、AWOP-09-10-C0 | DONE |

専用Group Branch `awop-09-08-artifact-storage`でC0／C1を受入し、コミット`0b32baa`のRepository-wide Gate（全1420 Test中1187 passed／0 failed／233 skipped、Lint／Typecheck／Build成功）を確認した。PR #89のHigh 4件を要件へ照合して修正が必要と判定し、Secret scan信頼境界のR1、durable lifecycle／削除再照合のR2、Transaction-bound共有のR3は局所Validationと必要な専用DB Gate確認後に`DONE`へ受入した。最新main統合後HeadのUnit Testで検出されたMigration baseline shape不一致もR4のFresh Migration／DB Gate確認後に`DONE`へ受入した。Head `0d02ddf1`への再レビューHigh 2件はR5でrollback補償とlifecycle再試行整合を修正し、専用DB Gateと変更後Head `efc7c1c2`のGitHub CI 4ジョブ成功を確認して、親AWOP-09-08を`DONE`へ戻した。旧`awop-02-07-contract-gates`の成果は参考Evidenceに限定する。

## 推奨順

1. AWOP-09-01とAWOP-09-02で通信境界を固定する。
2. DomainのRead Modelができた順にAWOP-09-03〜05を接続する。
3. AWOP-09-06〜10を並行し、最後にAWOP-09-11で画面横断の品質を確認する。

## 領域外

- Request、Task、Map、Human GateのDomain規則
- Runnerの実行枠、process制御、Operation Journal
- 外部プログラム向けAPI Token
- 完全Diff、Raw Log、未加工AI Sessionの自動送信
