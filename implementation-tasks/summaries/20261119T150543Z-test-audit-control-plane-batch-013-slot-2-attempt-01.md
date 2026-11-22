# test-audit-control-plane-batch-013 実行Summary

- Task: test-audit-control-plane-batch-013
- Worker: slot-2
- Attempt: 551e0040-cfba-4b60-8bfe-2604b0ea13c5
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:05:43.450Z

## 実行結果

静的調査で17宣言・通常17登録ケースを確認。暫定内訳 A 10、U 7、B/C/D/E/F 0。テスト実行なし。Aは対象の重要な境界に基づく暫定判断で、全代替テストとの重複・唯一性は網羅的に検証できていないため監査全体はpartial。

## 変更Path

- なし

## 検証

- read-only static inspection: 指定5ファイルのテスト本体、package.json、CI workflowとDB gate、関連正式Ticketを確認。テスト実行・外部接続なし。
- alternate-test comparison: 部分的。全候補とのboundary/fault一致比較は未完了。

## Findings

- 報告（未検証）: 対象基準は coordinator 指定 926772ffe2e8b13644de942190671860012db6c7。開始時の提供Git状態は同じ短縮HEAD 926772f、clean。現在HEADやその後の変更は独立に確認していない。
- 報告（未検証）: CI: .github/workflows/ci.yml:33-39 は通常checkを RUN_DATABASE_INTEGRATION=0 で実行し、package.json:45,52 と scripts/quality/run-compiled-tests.ts:98-110 はDB gate指定テストを通常実行から除外する。.github/workflows/ci.yml:158-195 は workflow_dispatch 時のworkflow DB gateを実行し、.github/actions/run-workflow-database-gates/action.yml:33-62 がR4–R7を明示、.github/actions/run-database-gate/action.yml:34 は統合フラグを1に設定する。従ってR4–R7は通常PR gateではなく手動DB gate対象で、実行条件を満たせるためDとはしない。R8にはDB skip条件がなく、compiled test discoveryの通常対象だが、実行結果は未確認。実行状況と検出価値の分類は重なりうる。
- 報告（未検証）: R4 tests/integration/awop-04-03-r4-durable-proposal-reservation.test.ts:330 — U: dedicated database configuration is required when the R4 gate is enabled。フラグ有効時にDB設定の妥当性を検査する安全ガード。重複判定にはCIセットアップ側との同一故障境界の比較が不足。
- 報告（未検証）: R4 :336 — A: recreated Controller integrations reserve once and create one Task。異なるclientから並行送信し1受理・1重複、再生成後重複、Task 1件、identity conflict、切断DBのunavailableを確認。永続競合と再起動の実DB境界。根拠は spec/implementation-tasks/04-workflow/tickets/AWOP-04-03-R4-pr18-durable-proposal-reservation.md:55-61。
- 報告（未検証）: R4 :445 — A: handoff failures remain fenced until reconciliation。handoff例外後に別clientからの再送がduplicateとなり再実行しないことを確認。R4 ticket:59の失敗境界。
- 報告（未検証）: R5 tests/integration/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts:491 — U: dedicated database configuration is required for the production ingress。DB要求時に設定を検査するガード、代替の同等性未確認。
- 報告（未検証）: R5 :499 — A: Supervisor production ingress uses fresh server state and reserves one Task handoff across recreated compositions。並行送信の単一受理、再送拒否、Task 1件、権限失効後の拒否を検査。call countも含むが主眼はproduction compositionと実DB、R5 ticket:49-54。
- 報告（未検証）: R5 :625 — U: a failed fresh snapshot is rejected before the production Gate。snapshot reader例外をSTALEとして拒否しGate/handoffを呼ばない。重要なfail-closedだが、実DB使用にもかかわらず同じfaultのunit代替の十分性を未照合。
- 報告（未検証）: R6 tests/integration/awop-04-03-r6-task-handoff-integrity.test.ts:301 — U: dedicated database configuration is required when the R6 gate is enabled。DB設定の安全ガード、代替の同等性未確認。
- 報告（未検証）: R6 :307 — A: missing, rejected, and malformed handoffs roll back Task writes。1登録テスト内の逐次ループ6入力: undefined、null、empty-object {}、null-task-id {taskId:null}、invalid-task-id {taskId:'task id'}、rejected {outcome:'REJECTED',taskId:...}。それぞれhandoff後の例外、RESERVED/null、duplicate、挿入Taskのrollbackを確認。6つの個別登録ではなく途中失敗で後続は実行されない。R6 ticket:48-53。
- 報告（未検証）: R6 :353 — A: a foreign Project Task cannot satisfy the handoff。別Projectの既存Task IDを拒否し予約をRESERVEDに保つ。実DBのProject境界、R6 ticket:37-40。
- 報告（未検証）: R6 :382 — A: a valid handoff commits with its Task ID and replay does not create another Task。COMMITTEDとTask ID、同一完了の再送、duplicate、Task1件を確認。実DB transactionと冪等性、R6 ticket:50-53。
- 報告（未検証）: R6 :419 — A: concurrent sends reserve once and create only one Task。同時2操作の一方のみreserve/commit、他方duplicate、Task1件と永続COMMITTEDを確認。R4とはrepository直接境界が異なるため同一テストとは断定しない。
- 報告（未検証）: R6 :473 — U: the database rejects a COMMITTED reservation without a Task ID。生SQL INSERTの失敗のみassert.rejectsで確認し、特定の制約やエラーを照合しないため、別のSQL/DB障害でも通る可能性がある。DB guard自体はR6 ticket:50-51の重要要件だが、検出力の確定には制約とfixtureの追加照合が必要。
- 報告（未検証）: R7 tests/integration/awop-04-03-r7-reserved-reconciliation.test.ts:425 — U: dedicated database configuration is required when R7 integration is enabled。DB設定の安全ガード、代替の同等性未確認。
- 報告（未検証）: R7 :431 — A: restart reconciles one RESERVED row to the existing Task without creating another Task。起動時fence、既存TaskへのCOMMITTED収束、reconcile再実行後もTask1件を確認。R7 ticket:47-52。
- 報告（未検証）: R7 :485 — A: restart re-enumerates an IN_DOUBT row, keeps the fence closed, then converges after evidence。証拠不足でBLOCKED/IN_DOUBT、再生成後に証拠を与えてCOMMITTED/fence解除を確認。実DB復旧の境界、R7 ticket:47-53。
- 報告（未検証）: R8 tests/integration/awop-04-03-r8-server-owned-proposal-boundary.test.ts:20 — A: accepts a typed Task Plan only after Project-scoped persisted references resolve。repository経由のreaderを使いaccept、欠落時NOT_FOUND、他Project時PROJECT_SCOPE、参照入力のprojectを確認。DB clientはmockであり実DB照合ではない。R8 ticket:70-76。
- 報告（未検証）: R8 :191 — U: fails closed when a server-owned reference read fails。REPLANのevidence reader例外をNOT_FOUNDに変換して拒否する。R8 ticket:75-76のfail-closedに関係するが、同じ入力・fault・結果を覆うunit代替の有無は未確認。
- 報告（未検証）: 登録数: R4 3、R5 3、R6 6、R7 3、R8 2、計17。before/afterはテスト宣言に含めない。R6 :307の6入力および:419の2並行操作はテスト内部のループであって追加登録ではない。skipにより実際に実行される件数は環境依存。
- 報告（未検証）: B/Eは一致する代替を確認できず採用なし。C/Fの根拠なし。Dは手動DB gateの存在を踏まえ採用なし。分類は個別テストが持つ複数assertion全体の主分類であり、弱いassertionや実行条件との重複を否定しない。

## Follow-up

- U 7件の同一境界・結果・faultを持つ代替テストおよびDB設定ガードとの比較を行い、R6:473の制約特定可能性を確認する。
- 最終HEADと指定baselineの一致を読み取り専用のGit情報で確認する。
