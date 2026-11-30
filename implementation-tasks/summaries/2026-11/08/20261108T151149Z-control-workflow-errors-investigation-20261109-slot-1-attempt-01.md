# control-workflow-errors-investigation-20261109 実行Summary

- Task: control-workflow-errors-investigation-20261109
- Worker: slot-1
- Attempt: 0420ac87-e93e-4452-a02e-287d0dd78af8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-08T15:11:49.230Z

## 実行結果

読み取り専用調査の結果、次の候補は evaluator-replan の Error identity registry の除去です。ただし、許可された読取範囲外の利用者を確認できないため、安全な削除としては未確定です。実装・受入判定は行っていません。

## 変更Path

- なし

## 検証

- shasum -a 256（指定された4ファイル）: evaluator-replan、evaluator-result acceptance、Explore Worker Command、task-transport のすべてが契約に指定された SHA-256 と一致。
- 指定範囲のソース・テスト・要件の読み取りと参照検索: 実施。テスト、DB、外部接続は実行していない。

## Findings

- 報告（未検証）: 観察: src/shared/error-family.ts:2 は発行した Error を WeakSet に登録して identity 判定する。evaluator-replan と evaluator-result acceptance はこの仕組みを使うが、指定された workflow、task-transport、unit／integration tests の範囲では、それぞれの isError を本番コードで呼ぶ箇所は見つからなかった。両者の code は src/control-server/runner-transport/task-transport.ts:243 で診断の許可リストに含まれ、同ファイル:320 の own data property 読取と :332 の診断生成に使われるため、helper の利用がないことを理由に code を削除できない。
- 報告（未検証）: 観察: src/control-server/workflow/evaluator-replan/evaluator-replan-contract.ts:111, :191 は name、code、field、message を持つ Error を作る。classifyEvaluatorResult は :396 で入力検証を失敗に変換し、:359 で Project／Task、Execution attempt・version、Contract ID・version・digest を照合した後、:410 付近で DUPLICATE、NO_REPLAN または PROPOSAL を返す。本番入口は src/control-server/workflow/task-workflow-production-continuation.ts:442。tests/unit/awop-04-07-d1-replan-classification-stale.test.ts:303, :371 は identity helper と code で stale・必須入力の失敗を検査している。
- 報告（未検証）: 観察: src/control-server/workflow/evaluator-result/evaluator-result-acceptance.ts:69 は別の Error family を作る。同ファイル:109 の ACCEPTED_INPUTS と ACCEPTED_RESULTS は発行済み入力・結果の能力を認証する registry であり、Error identity registry とは用途が異なる。:222 以降では入力と Validation receipt を照合し、runner の例外を RUNNER_FAILED、結果検証例外を RESULT_INVALID に変換して元の例外を露出しない。PASS、resultId、完全な入力一致を確認してから結果を発行する。本番では task-workflow-production-continuation.ts:204 が receipt を再発行し、workflowStep :47 が原因を包む。task-transport.ts:2848 は認証された結果処理の診断と拒否／一時利用不可に変換し、同ファイル:2832 付近では Serializable transaction 内で認可を再確認する。
- 報告（未検証）: 観察: src/control-server/workflow/explore-worker-command/explore-worker-command-contract.ts:123 の Error family は :933 の catch で自分の検証失敗を再送出し、それ以外の例外を汎用入力エラーにサニタイズするため、単に identity 判定を削除すると挙動が変わる。task-workflow-production.ts:97 と task-workflow-production-input.ts:286 が Command を生成し、explore-worker-result/explore-worker-result-contract.ts:982 および explore-result-acceptance/explore-result-acceptance-input.ts:269 は検証失敗をそれぞれ別の失敗に変換する。指定範囲内では Explore Worker Command の code の task-transport 診断許可リストへの登録は見つからなかったが、他の消費者が存在しないことや code の削除可能性は確認できていない。
- 報告（未検証）: 提案: 次の最小候補は evaluator-replan 単独。対象は src/control-server/workflow/evaluator-replan/evaluator-replan-contract.ts と tests/unit/awop-04-07-d1-replan-classification-stale.test.ts。既存 fail の中で標準 Error を直接生成し、必要な name、own code、field、message を維持して defineErrorFamily とその create／is を除く。テストは identity helper の代わりに Error と code・field を確認する。診断のための装飾は維持し、新しい class、message 分類、identity registry、forwarding file は追加しない。
- 報告（未検証）: 提案の検証範囲: 既存 replan unit test の stale Execution／Contract、必須 processed IDs／分類、重複・NO_REPLAN・PROPOSAL を維持し、エラーの name、code、field、message と元例外を漏らさない変換を必要なケースで確認する。tests/unit/awop-04-13-result-continuation.test.ts:671 の transport 診断テストで許可 code と非公開情報の除去を維持する。対象 TypeScript 検査と lint も必要。retry、認可、execution identity、報告 outcome と transaction の順序は変更しない。
- 報告（未検証）: 未解決: evaluator-replan の create／is は export されている。許可された読取範囲外の Control Plane 利用者や公開契約の有無は確認していないため、その削除は対象全体の参照・契約確認後に限る。Explore の identity catch をなくす安全な具体策には、外部由来例外と内部 validation failure の区別、および既存 code・field を同時に保つ証拠がさらに必要。pending Result を維持して後で再試行する経路は task-workflow-production-continuation.ts:621 にあり、例外処理の変更で失わせてはならない。

## Follow-up

- evaluator-replan の export の全利用者と契約を確認できる読取範囲を指定する。確認後に上記の局所変更を実装候補として確定する。
