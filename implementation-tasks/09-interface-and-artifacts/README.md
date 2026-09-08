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
| AWOP-09-08-R6 | [PR #89 rollback補償失敗のdurable cleanup](./tickets/AWOP-09-08-R6-pr89-durable-rollback-cleanup.md) | 5 | R5、AWOP-09-10-C0、B-04 | DONE |
| AWOP-09-08-R7 | [PR #89 DELETE_FAILED cancel再照合](./tickets/AWOP-09-08-R7-pr89-delete-failed-cancel-reconcile.md) | 2 | R6、B-04 | DONE |
| AWOP-09-08-R8 | [PR #89 cleanup中Artifact ID再利用Fence](./tickets/AWOP-09-08-R8-pr89-cleanup-reuse-fence.md) | 3 | R7、B-04 | DONE |
| AWOP-09-08-R9 | [PR #89 削除確認不能のdurable failure再照合](./tickets/AWOP-09-08-R9-pr89-deletion-read-failure-reconcile.md) | 3 | R8、B-04 | DONE |
| AWOP-09-08-R10 | [PR #89 body write前のdurable staging ownership](./tickets/AWOP-09-08-R10-pr89-durable-staging-ownership.md) | 5 | R8、R9、B-04 | DONE |
| AWOP-09-08-R11 | [PR #89 transaction結果不確実性の再照合](./tickets/AWOP-09-08-R11-pr89-commit-ambiguity-reconcile.md) | 3 | R10、B-04 | DONE |

専用Group Branch `awop-09-08-artifact-storage`でC0／C1とR1〜R11、親Acceptance Criteriaを受入した。Head `3466dbbb`への再レビューHigh 2件は、補償失敗のdurable recoveryをR6、`DELETE_FAILED` cancel前のVolume再照合をR7で修正した。その後のPR #89 Head `64298705`への再レビューHigh 3件は要件違反と確認し、R8〜R10へ分割した。最終Head `0490a87d`への再レビューで、commit後reject時の補償deleteが正常bodyを消すHigh 1件を確認し、R11で補償前再照合とcommit-after-reject回帰を追加した。R11の専用DB Gate 28/28と変更後PR Head `81decf2`のBuild／Lint／Typecheck／Unit Test成功を確認し、親を`DONE`へ最終受入した。旧`awop-02-07-contract-gates`の成果は参考Evidenceに限定する。

### AWOP-09-09 分割済み子チケット

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-09-C0 | [Artifact Secret検査と隔離](./tickets/AWOP-09-09-C0-secret-scan-quarantine.md) | 4 | AWOP-05-05、AWOP-09-08 | DONE |
| AWOP-09-09-C1 | [伏字Preview・再検査](./tickets/AWOP-09-09-C1-redaction-preview-rescan.md) | 4 | C0 | DONE |
| AWOP-09-09-C2 | [検査Queue・送信再試行](./tickets/AWOP-09-09-C2-scan-queue-send-retry.md) | 4 | C0、C1、AWOP-05-05 | DONE |
| AWOP-09-09-R1 | [PR #94 PEM Private Key伏字](./tickets/AWOP-09-09-R1-pr94-pem-redaction.md) | 2 | C1、PR #94レビュー指摘 | DONE |
| AWOP-09-09-R2 | [PR #94 Scanner Compositionと送信入口接続](./tickets/AWOP-09-09-R2-pr94-scanner-composition.md) | 5 | C0、C2、AWOP-09-08-C1 | DONE |
| AWOP-09-09-R3 | [PR #94 同一Artifact送信の直列化](./tickets/AWOP-09-09-R3-pr94-artifact-serialization.md) | 3 | C2 | DONE |
| AWOP-09-09-R4 | [PR #94 自動Artifactの検査・送信snapshot固定](./tickets/AWOP-09-09-R4-pr94-automatic-artifact-snapshot.md) | 3 | R1、R2、R3、PR #94再レビュー指摘 | DONE |
| AWOP-09-09-R5 | [PR #94 current main Build Typecheck修正](./tickets/AWOP-09-09-R5-pr94-ci-build-typecheck.md) | 0.5 | C0、C1、C2、R1、R2、R3、R4、現行`origin/main`、PR #94 Build失敗 | DONE |

2026-09-07〜08、AWOP-09-09-C0／C1／C2を専用Group Branchへ集約し、既知形式Secretの検出・隔離、伏字Preview／再検査、Queue直列化・再送を確認した。PR #94レビューでPEM伏字、既存手動／自動送信入口へのComposition、同一Artifact直列化の不足を確認したため、R1〜R3を追補した。R1〜R3のReport、実差分、局所Validationを確認して各Ticketを`DONE`へ受入済みだが、再レビューで自動Artifactのmutable payload差し替えによる未検査送信経路が判明したためR4を起票した。R4はimmutable snapshotのEvidenceで`DONE`へ受入した。current main統合後Buildでsnapshot Unit Fixtureの型エラーが検出されたためR5を起票し、R5と変更後HeadのPR #94 CI、親Acceptanceの最終確認が残るため親Ticketは`IN_PROGRESS`である。

R5はcurrent main統合後のsnapshot Unit Fixture型エラーだけを修正し、対象Unit 4/4、Spikes／Runner Typecheck、対象Lint、差分検査、変更後PR #94のBuild／Lint／Typecheck／Unit Test全成功を確認して`DONE`へ受入した。親AWOP-09-09は未完了の親Acceptance Criteriaがあるため`IN_PROGRESS`を維持する。

## 推奨順

1. AWOP-09-01とAWOP-09-02で通信境界を固定する。
2. DomainのRead Modelができた順にAWOP-09-03〜05を接続する。
3. AWOP-09-06〜10を並行し、最後にAWOP-09-11で画面横断の品質を確認する。

## 領域外

- Request、Task、Map、Human GateのDomain規則
- Runnerの実行枠、process制御、Operation Journal
- 外部プログラム向けAPI Token
- 完全Diff、Raw Log、未加工AI Sessionの自動送信
