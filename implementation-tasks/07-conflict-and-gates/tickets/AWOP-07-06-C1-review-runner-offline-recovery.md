# AWOP-07-06-C1: Conflict Review Runner選択とOffline再開

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.5
- 対応AC：AC-05、AC-15、AC-19
- 親チケット：AWOP-07-06
- 依存：AWOP-07-06-C0

## 目的

Queue登録前／開始後でReview実行Runnerを正しく選び、Offline時は別Runnerへ移さず保存済みArtifactから新Executionで再開する。

## 対象

- [x] Queue登録前はTask作成元Runnerを選ぶ
- [x] 開始後はAssignee Runnerを選ぶ
- [x] Offline時にWAITINGへ移す契約を接続する
- [x] 保存済みArtifactから新Executionで再開する
- [x] stale Contract／Map／重複Resultを拒否する

## 受け入れ条件

- [x] Claim前後で指定Runnerを選ぶ
- [x] Offline中に別Runnerへ移行しない
- [x] stale ResultをDecisionへ適用しない

## 検証

- [x] Runner選択Unit Test
- [x] Offline／stale／重複Result障害Test

## Write Scope

- `src/control-server/conflict/conflict-review-runner-recovery.ts`（新規。C0のConflict Review input／resultを再利用し、Claim前はTask作成元Runner、Claim後はAssignee Runnerを選択する境界、Offline時のWAITING・同一Runner維持・保存済みArtifactからの新Execution識別、stale Contract／Map／重複Resultの拒否を副作用なしで定義する）
- `tests/unit/awop-07-06-c1-review-runner-offline-recovery.test.ts`（Claim前後のRunner選択、別Runnerへの自動移行拒否、Artifactからの新Execution、stale／重複Result拒否を確認する最小Unit／障害Testだけ）
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-06-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のC0 Contract／Trigger、Conflict Input／Snapshot／Decision、Requester／Runner Supervisor Adapter内部、Runner登録・認証、Queue／Task／Claim／Reservationの永続化・mutation、Artifact本体保存、Execution作成処理、Human Gate lifecycle、API／UI、Prisma Schema／Migration、既存Test、`package.json`、共有tsconfig、Ticket statusは変更しない。実行・保存ポートへの接続が必要になった場合は追加Schemaや全体回帰Testへ広げずCoordinatorへ返す。

## Coordinator受入記録

2026-09-15: attempt-01のReport、Summary、実差分を確認した。変更は指定されたRunner選択／Offline復旧Contractと専用Unit／障害Testだけで、Claim前はTask作成元Runner、Claim後はAssignee Runnerを選び、Offline時はWAITINGのまま同一RunnerとArtifact参照を保持して新Execution識別へ渡す。C0のReview input／resultへ再結合し、Snapshot ID／Hash、Contract、Evidenceを検証してstale／重複ResultをDecision適用前に拒否することを確認した。対象Lint、3件のUnit／障害Test、control-plane-testsの型検査、`git diff --check`が成功しているためC1を受入可能とする。永続化・実Runner移行・別Worker作成は対象外のまま維持されている。
