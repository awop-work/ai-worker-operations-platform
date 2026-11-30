# control-error-callers-review-20261107 実行Summary

- Task: control-error-callers-review-20261107
- Worker: slot-1
- Attempt: a519e7c4-18da-47b3-ad28-75315a6f1b5c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-06T21:58:46.028Z

## 実行結果

指定範囲でエラー生成、診断、Cancel の再試行とロールバックを追跡した。3系統をまとめて簡素化できるが、Evaluator の code と Cancel の retryable を単純な Error に置き換える際に失うと、既存の診断または再試行が変わる。

## 変更Path

- なし

## 検証

- 指定範囲の静的調査: 完了。契約に従いテスト実行、ファイル変更、外部接続、DB操作は行っていない。

## Findings

- 報告（未検証）: 観測: evaluator-replan と evaluator-result-acceptance はそれぞれ native Error に own property の code と field を付与し、defineErrorFamily が name を設定して WeakSet に発行済み identity を記録する。field はメッセージにも含まれる（src/control-server/workflow/evaluator-replan/evaluator-replan-contract.ts:106、src/control-server/workflow/evaluator-result/evaluator-result-acceptance.ts:64、src/shared/error-family.ts:2）。指定された本番範囲では両 is predicate の呼び出しは見つからず、テストはそれらを使って code を確認している（tests/unit/awop-04-07-d1-replan-classification-stale.test.ts:305、tests/unit/awop-04-07-d0-evaluator-input-result-contract.test.ts:516、tests/unit/awop-04-08-evaluator-validation-contract-binding.test.ts:164）。この結論は指定された読取範囲に限る。
- 報告（未検証）: 観測: 本番の EVALUATION 分岐は classifyEvaluatorResult を直接呼ぶ（src/control-server/workflow/task-workflow-production-continuation.ts:439）。Evaluator acceptance は workflowStep 内で呼ばれ、失敗時は元 Error が cause として保持される（同ファイル:48、:203）。task-transport は両系統の code を許可リストに含め、Error の own data property code を直接、または workflowStep の cause から診断に取り込む（src/control-server/runner-transport/task-transport.ts:243、:320、:332）。したがって発行 identity を使わないことは code が不要であることを意味しない。受付失敗は通常 ingress rejection に分類され、対象の validation persistence error や transaction conflict は unavailable とされる（同ファイル:2775、:2848）。
- 報告（未検証）: 観測: acceptance の runner 例外は RUNNER_FAILED、結果検証例外は RESULT_INVALID に変換される（src/control-server/workflow/evaluator-result/evaluator-result-acceptance.ts:250）。名前や field を参照する本番 caller は指定範囲では確認できなかったが、field とメッセージは現在生成される情報であり、範囲外の利用は未確認。WeakSet predicate を削除すると、発行元 identity の判定は失われる。
- 報告（未検証）: 観測: Cancel repository は P2034、P2002、23505 を direct code または meta.code から認識し、insert 時に persistence code と retryable: true を持つ Error に変換する（src/control-server/persistence/cancel-terminal-application-repository.ts:238、:254、:756）。単独 create は Serializable transaction を最大3回実行し、これらの DB code または retryable: true で再試行し、非 retryable は送出、枯渇時は非 retryable persistence error を送出する（同ファイル:206、:259、:814）。
- 報告（未検証）: 観測: Cancel terminal transaction は同じ transaction 内で状態更新、履歴、Audit、application 作成、依存通知を行い、repository の例外を transactionError に渡す（src/control-server/task-assignment/cancel-terminal-transaction.ts:201、:234、:242、:269）。transactionError は既発行の transaction error を同一オブジェクトで再送出し、それ以外の retryable conflict を transaction persistence error の retryable: true に変換する。外側は同じ条件で最大3回 transaction 全体を再試行し、枯渇時は非 retryable persistence error となる（src/control-server/task-assignment/cancel-terminal-transaction-evidence.ts:40、:52、src/control-server/task-assignment/cancel-terminal-transaction-input.ts:39、:75）。repository の code はこの経路では transaction error に翻訳される一方、retryable は分類に使われる。
- 報告（未検証）: 観測: 例外が transaction callback から外へ送出されることがロールバックに必要。既存の実DBテストは Audit 失敗後に Task が CANCELING、Reservation が HELD、application が未作成であることを確認する（tests/integration/awop-07-12-r4-atomic-cancel-terminal.test.ts:365）。既存 unit test は P2034 の再試行と既発行 transaction error の identity 保持を確認する（tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts:128、:176）。
- 報告（未検証）: 提案: 3系統を一組として、各既存 fail 経路で Object.assign(new Error(message), { code, field, ... }) を直接送出し、対象の defineErrorFamily factory と未使用 predicate を削除する。Evaluator は own code、現行 field・message・name を維持し、テストを Error と具体的な code／field の確認へ更新する。Cancel repository は現行 code、field、message、name、retryable を維持する。新たな互換 wrapper や custom class は不要。共有 defineErrorFamily 自体や、別系統の transaction error identity はこの変更対象に含めない。
- 報告（未検証）: 提案: outcome を使う場合も、transaction 内の途中失敗を正常 return して commit させてはならない。rollback 後に transaction 全体を再実行できる境界まで失敗を伝え、P2034・P2002・23505・retryable: true、非 retryable の即時失敗、3回枯渇時の分類、既存の認可と冪等性を維持する必要がある。このため直接 Error を送出する案が最小。
- 報告（未検証）: 必要な focused tests: 実際の replan stale error と acceptance mismatch error が task-transport の直接診断または workflowStep causeCode に届き、既存の rejection／unavailable 分類と非公開情報の扱いを維持すること。Cancel は repository insert の direct／meta conflict と retryable 伝播、外側 transaction 全体の再試行、非 retryable 即時失敗、3回枯渇、transaction error の identity 維持を確認する。実DBでは application 作成付近での失敗・競合後に部分更新が残らず、再試行が一度だけ適用されることを既存 atomic test と併せて確認する。
- 報告（未検証）: 未解決: 指定範囲外の caller や正式 Ticket・ADR は読取対象に含まれないため、export 削除の全利用者への影響と、name・field の範囲外での契約は断定できない。実DB競合の再現性と必須 CI 環境も未検証。仕様上は Evaluator 不合格時に Supervisor へ戻す（requirements/04-workflow.md:59）。

## Follow-up

- なし
