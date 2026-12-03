# AWOP-08-06-C1: VERIFIED Impact接続と無効化

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.4、13.10、13.11
- 対応AC：AC-02、AC-12、AC-15
- 親チケット：AWOP-08-06
- 依存：AWOP-08-06-C0、IP-04のVerifierと検証Snapshot

## 目的

Verifier SnapshotへVERIFIED Impactを結び、Contract・Code・Impact変更時に無効化し、Remote統合前はBASELINEへ進めない。

## 対象

- [x] SnapshotにVERIFIED Impactを結び付ける
- [x] Contract、Code、Verified Impact変更時に無効化する
- [x] Remote統合後だけBASELINE候補へ進める
- [x] stale Contract、変更後Snapshot、Local mergeのみを拒否する

## 受け入れ条件

- [x] 検証後変更でVERIFIEDを無効化する
- [x] Local Branch統合だけでBASELINEにしない
- [x] Snapshot／Evidence／Node参照の整合を保つ

## 検証

- [x] Workflow／DB Integration Test

## Write Scope

- `src/control-server/analysis/task-impact-workflow.ts`（新規。C0のTask ImpactをVerifier／検証Snapshotへ結び付け、Contract・Code・Verified Impactの変更でVERIFIEDを無効化し、Remote基準Branch統合確認前のBASELINE遷移を拒否するWorkflow境界だけ）
- `src/control-server/persistence/task-impact-workflow-repository.ts`（新規。既存TaskImpact、MapVersion／MapVersionNode、Evidence、検証Snapshotに相当する既存のProject-scoped Recordを再利用した最小Transaction Port／Adapterだけ。追加Schemaは作らない）
- `tests/unit/awop-08-06-verified-impact-workflow.test.ts`（段階遷移、stale Contract／Snapshot、Code／Impact変更による無効化、Local merge拒否を確認する最小Unit Testだけ）
- `tests/integration/awop-08-06-verified-impact-workflow.test.ts`（既存の専用DB Test基盤でProject／Task／Node／Map Version／Evidence／Snapshot参照と失敗時の部分保存なしを確認する最小DB Integration Testだけ）
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-06-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のC0 `task-impact.ts`、既存Map制約、Conflict Input／Snapshot、Verifier／Evaluator本体、Remote／Git実行、Task／Queue／Claim／Reservation Workflow、Artifact本体、API／UI、Prisma Schema／Migration、既存Test／Fixture、`package.json`、共有tsconfig、Ticket statusは変更しない。検証Snapshotの正本が既存Portで表現できない場合は、追加Schemaや全体回帰Testへ広げずCoordinatorへ返す。

## Coordinator検証メモ（2026-09-15）

Worker-2 attempt-03のReport回収後、Coordinator環境の専用`awop_test`へ接続してFocused DB Integration Testを実行した。skipではなく実行されたが、VERIFIED bind後のPersistence readで`TASK_IMPACT_WORKFLOW_REPOSITORY_INVARIANT_VIOLATION`が発生したため、C1は未受入とする。実装の修正後に同じ専用Testを再実行する。

attempt-04修正後も同じ失敗を再現した。原因は`toImpact`が`parseTaskImpact`へ渡す再構成値に必須の`repositoryId`を含めていないことと特定した。`repositoryId`を既存Map VersionのRepository参照から復元し、同じFocused DB Integration Testで確認する。

## Coordinator検証記録（2026-09-15）

Worker-2 attempt-05のReportを回収し、`toImpact`が既存Map Versionの`repositoryId`をTask Impactのトップレベルへ復元する修正を確認した。Worker側のFocused compiled Unit Test（5件）、変更ファイルのLint、`db:validate`、`db:generate`、Persistence再構成Smoke Test、`git diff --check`は成功している。Worker環境では未設定だった専用DB検証をCoordinator環境の専用`awop_test`で再実行し、Focused DB Integration Testは1件実行・1件成功・skipなしだった。これにより、Snapshot／Evidence／Task Impact／Map NodeのProject参照整合、VERIFIEDからの無効化、stale Contract／SnapshotとLocal mergeの拒否を受入とする。

なお、Repository全体のTest Typecheckには本TicketのWrite Scope外で既存の`conflict-review-trigger.ts`に起因するTS2554が残るため、C1のScoped検証結果とは分離して記録する。Runtime受入Gateは最新attemptの`outcome=completed`を要求するため、attempt-06ではこのCoordinator DB Evidenceと現在の差分・AC・局所Validationを再確認し、実装・Testを変更または追加せずに`completed` Reportを返す。新しい不整合が見つかった場合だけ、その内容をReportへ記録する。
