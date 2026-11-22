# test-audit-control-plane-batch-024 実行Summary

- Task: test-audit-control-plane-batch-024
- Worker: slot-1
- Attempt: d68f153c-7e4f-492e-a9d7-05de2bf8383f
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:27:18.982Z

## 実行結果

静的調査の結果、対象は15件のtest宣言・登録時15ケースで、動的なtest登録はない。主分類はA 12件、U 3件、B/C/D/E/F 0件。別軸のCI実行状況として15件すべてが現行CIではDB本体を実行しないD相当であり、価値の分類と重複する。テスト実行やファイル変更は行っていない。

## 変更Path

- なし

## 検証

- 静的調査のみ（テスト実行なし）: 対象全15宣言、内部ループ、package.json、CI workflowとworkflow DBゲート、要件を確認。実際のCI結果・テスト成否は未検証。

## Findings

- 報告（未検証）: 実行条件: tests/integration/awop-06-08-resume-priority-execution.test.ts:33-59,622-635 は RUN_DATABASE_INTEGRATION=1 と localhost/127.0.0.1/::1 の専用 awop_test DB URL を要求する。.github/workflows/ci.yml:33-39 の通常checkは明示的に0を設定し、package.json:43-45,52 と tsconfig.control-plane-tests.json:85 により通常実行では発見されてもskipされる。PRのDBゲート一覧（.github/workflows/ci.yml:68-105）と手動workflowゲート（.github/actions/run-workflow-database-gates/action.yml:1-95、および他のゲート定義への対象ファイル参照検索）に対象はない。したがって現行CIイベントでは15件とも実質未実行で、Dは実行状況の重複ラベル。条件を満たすローカル実行は可能であり、恒久的に到達不能という意味ではない。
- 報告（未検証）: 根拠: specの requirements/07-conflict-and-gates.md:108,232-234 は再開時の最新競合判定、Reservation維持、同一Runnerの新Executionを規定する。requirements/10-deployment-and-quality.md:120-121,134 はRunner再接続と復旧境界を要求する。対象は全件DB統合テストであり、個々の固有性は確認できた範囲での判断であって、全リポジトリで代替が存在しない証明ではない。
- 報告（未検証）: tests/integration/awop-06-08-resume-priority-execution.test.ts:633 — A: released WAITINGから新Execution/Leaseを作成、Claim・Reservation維持、OutboxとTask versionを確認し、旧Executionを非currentとして拒否する。新規再開とフェンシングの実DB境界。
- 報告（未検証）: tests/integration/awop-06-08-resume-priority-execution.test.ts:731 — A: 1登録ケース内で LEFT、VIEWER、MISSING_TASK_EXECUTE を順に実行し、権限失効後の拒否とTask/Claim/Lease/Execution/履歴/Outbox不変を検証する。3個のtest登録ではない。
- 報告（未検証）: tests/integration/awop-06-08-resume-priority-execution.test.ts:767 — A: 未コミットのmembership失効と別のcaller-owned transactionでのresume競合を試し、永続化エラー、WAITING維持、失効コミット後の再開拒否を検証する。
- 報告（未検証）: tests/integration/awop-06-08-resume-priority-execution.test.ts:789 — A: 履歴ID生成で失敗を注入し、caller-owned transactionが失敗を捕捉して別user変更をcommitしてもresume関連行がすべて元通りであることを確認する。
- 報告（未検証）: tests/integration/awop-06-08-resume-priority-execution.test.ts:832 — U: Execution作成後のvalidation read失敗をProxyで注入し、rollbackと外側transactionの継続を確認。実DB原子性の価値はあるが、:789との実際の故障段階・検出差とユニット代替の十分性について追加照合が必要。
- 報告（未検証）: tests/integration/awop-06-08-resume-priority-execution.test.ts:897 — U: restore rebindのpost-CAS claim read失敗とidentity mismatchを注入し、全行rollbackおよび外側transactionのsentinel commitを確認。内部検証順のidentityReads assertionも含む。1登録ケース内で model=[execution,lease] × rowIndex=[1,2] × invalidField=[projectId,taskId,claimId,runnerId] の16試行に加え最初のread失敗1試行を実施するが、別testは登録しない。実DB保証と内部読取順依存の切り分けが未確定。
- 報告（未検証）: tests/integration/awop-06-08-resume-priority-execution.test.ts:1018 — A: restore後に claim、reservation、repository のversion変更、oldExecution状態、oldLease世代、newSession閉鎖をそれぞれ試し、再開拒否と各行の不変を検証。6反復は1登録ケース。失敗時に後続反復が実行されない点に留意。
- 報告（未検証）: tests/integration/awop-06-08-resume-priority-execution.test.ts:1056 — A: restore後にqueue revisionを変え新Decisionを永続化し、明示指定された旧Decisionによる再開を拒否、書込みなしを検証。
- 報告（未検証）: tests/integration/awop-06-08-resume-priority-execution.test.ts:1110 — U: restore claimのCAS競合または再読込時のversion mismatchをProxy注入し、resume変更全体のrollbackと外側commitを確認する。failure=[cas,reread] の2反復は1登録ケース。:897のpost-CAS系との故障同等性と内部実装依存性は未確定。
- 報告（未検証）: tests/integration/awop-06-08-resume-priority-execution.test.ts:1169 — A: restore世代切替後、保持Claimを新世代・新Runner sessionに再bindし、旧Execution無効化、新Execution/Lease、Reservation、Outboxを実DBで検証する。
- 報告（未検証）: tests/integration/awop-06-08-resume-priority-execution.test.ts:1286 — A: production queue repositoryのdispatchでWAITING再開がREADYより優先され、transaction-bound resume後もREADY queue entryが未変更であることを検証する。
- 報告（未検証）: tests/integration/awop-06-08-resume-priority-execution.test.ts:1352 — A: 稼働中Executionがcapacityを占有する場合はWAITING再開をdispatchせず、両Execution状態とqueue entryが保持されることを検証する。
- 報告（未検証）: tests/integration/awop-06-08-resume-priority-execution.test.ts:1439 — A: 通常再開でDecision作成後にreservation versionが変わった場合に拒否し、Executionを増やさずTaskをWAITINGに保つ。:1018のreservationはrestore rebind境界であり同一条件とは断定しない。
- 報告（未検証）: tests/integration/awop-06-08-resume-priority-execution.test.ts:1459 — A: 通常再開でRepository baselineとversion変更後に拒否し、Execution数とWAITING状態を維持する。:1018のrepositoryはrestore後のversion変更であり同一入力ではない。
- 報告（未検証）: tests/integration/awop-06-08-resume-priority-execution.test.ts:1479 — A: RunnerをOFFLINEにした後の再開を拒否し、Execution数とWAITING状態を維持する。
- 報告（未検証）: B/Eには同一入力境界・結果・故障を検出する具体的代替が必要だが、本調査ではその十分性を確認できず割り当てていない。Fについて互換性・動的参照を網羅確認していないため廃止対象とは判定しない。提供された開始時git状態はbaseline 926772fに一致し、後続変更の証拠は見ていないがHEAD自体の独立検証はしていない。

## Follow-up

- CIのDBゲート対象に本ファイルを追加するか、重要ケースを既存の実行ゲートへ移すかを、実行時間とrestore generation共有の隔離条件を確認して判断する。
- Uの3ケースは同じ障害段階を検出する具体的な代替テストと、PostgreSQL savepoint/rollbackの実境界を比較して再分類する。
