# control-evaluator-error-design-review-20261112 実行Summary

- Task: control-evaluator-error-design-review-20261112
- Worker: slot-1
- Attempt: 848a62f4-daa4-40e3-9b0b-8c8f81ef2686
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-12T07:29:08.399Z

## 実行結果

指定された範囲の Evaluator 検証と直接呼び出しを調査した。期待される不正データは明示的な結果値に変換できるが、依存する既存 validator の例外分類と、範囲外の利用側は確認できないため、移行の完全性は未確定。

## 変更Path

- なし

## 検証

- 指定されたソース、テスト、requirements/04-workflow.md の読み取りと参照検索: 完了。テスト、DB、外部サービスは実行・使用していない。

## Findings

- 報告（未検証）: 観測: evaluator-input-contract.ts:800 は閉じたレコード、バージョン、識別子、実行・契約参照、Implementation／Validation Result、スコープとトレースの一致を検証して正規化する。evaluator-result-contract.ts:512 は入力スナップショット、受入条件・評価項目と証拠の完全性、プライバシー、集約判定、gate と failureClassification を検証する。requirements/04-workflow.md:150 は Evaluator の判定と検証記録の結合を要求する。
- 報告（未検証）: 観測: 両 validator は不正データに code と任意の field を持つ Error を投げ、外側の catch は識別済みの自 family の Error を再送出し、それ以外を汎用 invalid に置き換える。Result 内の Input 失敗は INPUT_CONTRACT_INVALID にまとめられる。依存 validator の catch も例外全般を invalid と扱い、Implementation Result は例外時に正規化済みスナップショット用検証へフォールバックする。したがって現在は予期せぬ実装障害も不正データに分類され得る。
- 報告（未検証）: 観測: 調査範囲の production 呼び出しは task-workflow-production.ts:132、task-workflow-production-continuation.ts:185、:436、:444、:505、および evaluator-result-acceptance.ts:200、:236。これらは正規化値か成功・例外を使い、Evaluator の Error の code／field は参照しない。acceptance は入力不正、結果不正、runner 失敗を別の outcome に変換する。一方、awop-04-07-d0-evaluator-input-result-contract.test.ts:312、:481 は code／field と拒否順序を直接検証する。指定範囲外の consumer の有無は未確認。
- 報告（未検証）: 提案: 両 contract に { ok: true, value } | { ok: false, code, field? } の明示的な検証 outcome を設け、各検証分岐とヘルパーで失敗値を返す。Result の Input 失敗だけを既存の INPUT_CONTRACT_INVALID に写像し、code／field は安全な固定値として outcome 上に保持する。呼び出し側が例外を必要とする境界では失敗 outcome から固定メッセージの通常の Error を生成する。Error に metadata や cause を付けず、メッセージで分類しない。既存の capability 用 WeakMap／WeakSet は認可境界なので変更対象に含めない。
- 報告（未検証）: 提案: acceptance は validator の失敗 outcome だけを既存の INPUT_INVALID／RESULT_INVALID に変換し、runner の例外は引き続き RUNNER_FAILED とする。予期せぬ例外は同じものとして不正データ扱いせず、既存の安全な上位境界へ伝播させる。Proxy の trap や accessor など、明示的に不正入力と扱う箇所では局所的に catch して固定の失敗 outcome を返し、入力や例外の生のメッセージを診断へ含めない。
- 報告（未検証）: 未解決: Task Contract、Implementation Worker Result、Validation Result などの依存 validator の内部や公開契約は read scope 外であり、期待される検証失敗と予期せぬ例外を識別可能か確認できない。特に Implementation の例外による fallback を単純に変更すると再検証の互換性や障害分類が変わる。実装前に許可された範囲で依存 validator の結果契約と直接 consumer を確認する必要がある。
- 報告（未検証）: 最低限の検証: 既存の複合不正ケースを outcome で維持し、入力 version と kind、結果 version と不正 input、トレース、完全性、プライバシーの code／field と優先順位を確認する。正規化済み Implementation スナップショットの再検証と、FAIL／INCONCLUSIVE／PASS の gate も維持する。
- 報告（未検証）: 最低限の検証: 両 contract で revoked Proxy、getPrototypeOf／ownKeys／getOwnPropertyDescriptor／配列 length の失敗、オブジェクト・配列の accessor、変化する配列を対象に、getter を実行せず安全に拒否またはスナップショットすること、秘密値や例外メッセージが漏れないことを確認する。予期せぬ内部例外を注入できる境界では invalid outcome に偽装されないことも確認する。
- 報告（未検証）: 最低限の検証: acceptance の invalid input／result、runner failure、receipt の拒否順序と入力一致、workflow の発行済み input／result ID の照合を確認する。transaction 内の continuation 失敗では書き込みが rollback され、意図した失敗 outcome のみが返り、rollback やその他の予期せぬ例外は伝播することを検証する。既存の task-workflow-production.ts:305 の identity による abort 識別と、awop-04-13-result-continuation.test.ts:375 の rollback テストを維持する。

## Follow-up

- 移行の完全性を判断するため、指定範囲外にある依存 validator の契約と Evaluator validator の全直接 consumer を読み取り対象に含める。
