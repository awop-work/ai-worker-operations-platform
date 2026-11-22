# test-audit-control-plane-batch-112 実行Summary

- Task: test-audit-control-plane-batch-112
- Worker: slot-2
- Attempt: 56aaf0b5-5ce0-45b0-8d2a-cdffc527d060
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T07:26:03.686Z

## 実行結果

静的な独立監査。実行時の末端ケース29件を A 28件、U 1件に分類。集約用の親test 3件を含む実行時testノードは32件、静的な登録呼出箇所は15箇所。テスト実行・ファイル変更なし。基準コミット926772ffe2e8b13644de942190671860012db6c7からの変更有無は確認できていない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象2ファイル、CI workflow、package.json、tsconfig、compiled-test runner、対象要件・Ticket: 完了。実行は禁止のためテスト・ビルド未実施。

## Findings

- 報告（未検証）: 分類はケース全体の主たる検出価値を表す。Aは重要な契約・境界を検出する保持候補であり、全リポジトリ中で唯一の検出であることを実行や網羅的比較によって証明したものではない。B/Eは同じ入力境界・結果・故障を検出する代替を確認できないため付けない。C/D/Fも根拠不足で0件。実行状況と価値は独立し、AまたはUのケースも実際のCI実行が失敗・未到達になり得る。
- 報告（未検証）: CI静的経路: .github/workflows/ci.yml:33-39 の regular check → package.json:51-53,43-45 の buildとtest:run:regular → tsconfig.control-plane-tests.json:69 の unit glob → scripts/quality/run-compiled-tests.ts:44-60,81-86,98-122 の compiled .test.js discoveryと実行。scripts/quality/database-gate-test-paths.ts:11-13,126-153 の除外対象は integration 配下のみで、対象unitファイルは除外されない。両ファイルにskip条件は見られない。CI完走や実際の実行は未確認。
- 報告（未検証）: 根拠仕様: spec/requirements/07-conflict-and-gates.md:216-228 はWorkerの直接作成禁止、Contract内作成、Contract外再承認、親の継続・依存待ちを規定。spec/implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-10-C0-child-task-proposal-create.md:23-34 は責務とWorktreeの分離、実行可能性を指定。
- 報告（未検証）: tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:78 A — unexpected storage failure: transaction例外の詳細を漏らさず汎用persistence拒否に変換。
- 報告（未検証）: tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:89 U — known rejection reasons: 正規のparent-not-found例外のコードと理由を保持。公開契約への重要性や同じ境界を検出する代替の有無は未確定。
- 報告（未検証）: tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:100 A — forged rejection code: 同じcodeとmessageを持つ偽Errorは既知拒否とみなさず汎用エラーへ変換。
- 報告（未検証）: tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:113 A — in-contract candidate: 分類、CREATE_CHILD_TASK、実行可否、責務・repository・worktree・assigneeを検証。併せてresultとchildTaskのfreezeも確認するが、それだけを主分類とはしない。
- 報告（未検証）: tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:127 A — typed child routing: 直接入力とWorker result形式をchildとして識別し、generic proposalをchild経路へ誤転送しない。
- 報告（未検証）: tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:151 A — contract外scope: requester再承認、非実行可能、requester approverとnextActionを検証。
- 報告（未検証）: tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:169 A — Worker CREATE直接操作を無効入力として拒否。
- 報告（未検証）: tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:176 A — 同一responsibilityと親Worktree再利用の2つの独立した不正入力について、それぞれ拒否を確認。
- 報告（未検証）: tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:197 A — server-owned親のresponsibility、worktreeId、scopeをそれぞれ欠落させ、各々fail closedを確認。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:93,95 の親1件＋動的子8件: invalidStatesはmissing child、different parent plan、parent not waiting、different parent execution、execution not waiting、missing approval、request not approved、superseded plan。各子はhandoffとcompletionの2経路を1 test内で順次確認するので、子8件であり16件ではない。全子は拒否とtask/plan writeなしを確認。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:95 A — missing child: handoff/completionで子欠落時の拒否とwriteなし。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:95 A — different parent plan: 親planの不一致で両経路が拒否しwriteなし。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:95 A — parent not waiting: 親がIN_PROGRESSの場合に両経路が拒否しwriteなし。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:95 A — different parent execution: executionのtaskId不一致で両経路が拒否しwriteなし。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:95 A — execution not waiting: execution RUNNINGで両経路が拒否しwriteなし。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:95 A — missing approval: approval欠落で両経路が拒否しwriteなし。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:95 A — request not approved: REJECTED requestで両経路が拒否しwriteなし。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:95 A — superseded plan: SUPERSEDED planで両経路が拒否しwriteなし。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:110,113 の親1件＋動的子4件: path=[handoff,completion] × plan=[existing,new]。共通で親子2件を同一planに書き換えることを検証。モックTransactionのため実DBのatomicityは証明しない。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:113 A — handoff with existing plan: 既存plan-2へ親子を結び、新planを作らない。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:113 A — handoff with new plan: 新planのapproved contract、revision 6、親子共通IDを検証。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:113 A — completion with existing plan: 完了経路で既存plan-2へ親子を結び、新planを作らない。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:113 A — completion with new plan: 完了経路で新planのapproved contract、revision 6、親子共通IDを検証。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:140,158,169 の親1件＋動的子8件: 不完全reservationの5変種、およびdecision=[OPEN,APPROVED,REJECTED]の3変種。caller入力とstored payloadは異なり、APPROVEDではstored nextContractを確認。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:158 A — missing request: reapprovalRequestId nullをREJECTEDとしrequest照会前に停止。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:158 A — missing contract: reapprovalContractVersionId nullをREJECTEDとしrequest照会前に停止。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:158 A — missing stored proposal: pendingPayload nullをREJECTEDとしrequest照会前に停止。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:158 A — reservation no longer held: RELEASED reservationをREJECTEDとしrequest照会前に停止。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:158 A — already rejected: reapprovalStatus REJECTEDをREJECTEDとしrequest照会前に停止。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:169 A — open: OPEN outcomeとstored proposal/request/contract識別子を確認。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:169 A — approved: APPROVED outcomeとcaller値でなくstored nextContract、stored contractVersionIdを確認。
- 報告（未検証）: tests/unit/awop-07-10-child-replan-lifecycle.test.ts:169 A — rejected: requestとapprovalのREJECTEDからREJECTED outcomeを確認。
- 報告（未検証）: カウント詳細: 静的登録呼出箇所は直接test 12箇所とループ内t.test 3箇所の計15。通常の全子到達を仮定した実行時登録は直接test 12件＋子20件＝32ノード。親3件は子を束ねるもので別の末端ケースとして二重計上しない。途中失敗時は後続子の登録・実行が減り得る。

## Follow-up

- 基準コミットと現在のHEAD・差分の照合が必要なら、read-onlyなGit状態確認手段を提供する。
- Uの既知拒否理由について公開契約と同一境界の代替テストを追加調査する。
