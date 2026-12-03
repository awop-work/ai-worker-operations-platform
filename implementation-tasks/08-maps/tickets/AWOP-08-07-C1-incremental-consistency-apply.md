# AWOP-08-07-C1: 増分一致判定とBaseline適用

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.4、13.5、13.12
- 対応AC：AC-09、AC-12、AC-14
- 親チケット：AWOP-08-07
- 依存：AWOP-08-07-C0

## Write Scope

- `src/control-server/analysis/incremental-consistency.ts`（新規。C0の増分解析結果、検証Snapshot、Verified Impact、Remote Integration Evidenceの一致判定と、既存Task Impact workflowへBaseline遷移を委譲する境界だけ）
- `tests/unit/awop-08-07-c1-incremental-consistency.test.ts`（三者不一致、Node未確定、Remote Commit不一致、成功時の適用判定を検証する最小Unit Testだけ）
- `tests/integration/awop-08-07-c1-baseline-apply.test.ts`（既存の専用`awop_test`基盤で一致時のBaseline遷移、失敗時の旧Baseline保持を確認する最小Integration Testだけ）
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-07-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

AWOP-08-07-C0のSource／Test、既存`task-impact-workflow.ts`／`task-impact-workflow-repository.ts`、Map Change Approvalの永続化、Map Schema／Migration、Map Node identity、Finalizer／Remote統合確認、IP-04のIntegration Evidence保存・Git内容照合、API／UI、既存Test、`package.json`、共有tsconfig、Ticket status、README、EXECUTION_ORDER、mainは変更しない。C1は不一致／Node未確定時に永続Approvalを作らず、既存Approval契約へ渡す候補を返すだけとする。既存のTask Impact workflow／Repository Portを再利用し、上記Scope外の接続やSchema設計判断が必要な場合は実装を広げずCoordinatorへ返す。

## 目的

Git差分、検証Snapshot、Verified Impactが一致する場合だけ新Map Versionを適用し、不一致・Node不明をApproval候補へ送る。

## 対象

- [x] Git差分／Snapshot／Verified Impact一致を判定する
- [x] 一致時に新Map Versionを適用する
- [x] 不一致／Node未確定をMap Change Approval候補へ送る
- [x] 増分失敗時のWAITINGと再試行を扱う

## 受け入れ条件

- [x] 三者一致時だけ自動適用する
- [x] 新Map Versionを確認時Remote Commitへ対応させる
- [x] 増分失敗時に旧Baselineを壊さない

## 検証

- [x] Snapshot不一致、rename、部分失敗障害Test

## Coordinator開始ゲート（2026-09-15）

- AWOP-08-07-C0は`DONE`で、確認時Remote Commitに紐づく`INCREMENTAL`解析結果、変更File、確認済み周辺Node範囲を利用できる。
- AWOP-08-06の`TaskImpactRemoteIntegrationEvidence`と既存Task Impact workflow／Repository Portを固定契約として利用する。IP-04全体とAWOP-04-11は未完了であるため、C1ではEvidence保存やGit内容照合の完了を仮定せず、入力の一致判定と未一致時のfail-closedだけを受入対象にする。
- C1は通常一致時の既存Baseline遷移を呼び出すが、Map Change Approvalの保存・承認・画面は後続AWOP-08-09の責務とする。不一致、Node同一性不明、増分失敗は適用せず候補／WAITING結果を返し、旧Baselineを変更しない。

Attempt-01は`local-test-db` Worker Hostプロファイルが利用不可または安全でないため、Codex実行前に終了した。これは実装／依存のBlockerではないため、`none`プロファイルで再Dispatchし、専用`awop_test`のDB GateはCoordinatorが実行する。

## Coordinator受入記録（2026-09-15）

- [x] attempt-02のReportを確認し、`_collect AWOP-08-07-C1`を実行した。WorkerのIntegration skipは環境差によるもので、実装／依存Blockerとは扱わない。
- [x] Coordinatorが専用`awop_test`で`tests/integration/awop-08-07-c1-baseline-apply.test.ts`を実行し、`2 passed / 0 skipped`を確認した。
- [x] Coordinatorが`tests/unit/awop-08-07-c1-incremental-consistency.test.ts`を実行し、`5 passed / 0 skipped`を確認した。
- [x] Report記載の変更範囲（`incremental-consistency.ts`とC1 Unit／Integration Test）を確認し、既存Task Impact workflow／Repository Portの再利用に限定されていることを確認した。不要な追加TestやScope外変更は受入対象に含めない。
- [x] Snapshot／Remote Commit／Verified Impactの不一致、Node未確定、rename、部分失敗、Baseline適用失敗をfail-closedで扱い、旧Verified／Baseline状態を変更しないことを確認した。
- [x] `git diff --check`、C1変更ファイルのESLintは成功。共有作業ツリーにある既存のScope外`conflict-review-trigger.ts`型エラーはC1の受入阻害要因としない。

Attempt-02は実装とUnit 5件を完了したが、Worker環境で専用`awop_test`が未設定のためIntegration 2件がskipとなり、`partial`で報告された。Coordinatorが同一Snapshotの専用DB Gateを実行して`2 passed / 0 skipped`を確認済みであり、実装差分・Testの追加変更は不要である。次回はoutcome-only retryとし、既存差分を再実装せず完了結果だけを報告する。
