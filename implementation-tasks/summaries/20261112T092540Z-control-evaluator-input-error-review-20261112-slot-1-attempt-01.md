# control-evaluator-input-error-review-20261112 実行Summary

- Task: control-evaluator-input-error-review-20261112
- Worker: slot-1
- Attempt: 3ca36368-5ec0-42a0-a04e-f0db202600f9
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-12T09:25:40.927Z

## 実行結果

指定範囲では、Evaluator input の分類を明示的な validation outcome に移し、workflow 境界で診断コードを渡す方針が安全です。既存の Error metadata は本番診断に使われるため、単純な Error への置換だけでは診断が変わります。範囲外の利用者と正式要件は確認できていません。

## 変更Path

- なし

## 検証

- 指定されたソースとテストの読み取り: 実施。契約上の制約に従い、テスト、DB、Git、外部サービスは使用していません。

## Findings

- 報告（未検証）: 観測: evaluator-input-contract.ts:86-106, 233-237, 990-992 は code と任意の field を持つ Error を生成し、外側の catch ではファミリー所属の失敗だけを再送出し、それ以外を一般の input invalid に変換します。内部の catch は Task Contract、Implementation Result、Validation Result の失敗をそれぞれの固定コードに変換します。
- 報告（未検証）: 観測: evaluator-result-contract.ts:478-490 は埋め込み input の失敗を EVALUATOR_RESULT_INPUT_CONTRACT_INVALID / input に変換します。evaluator-result-acceptance.ts:197-208 は input の失敗を EVALUATOR_RESULT_ACCEPTANCE_INPUT_INVALID / evaluatorInput に変換し、受理済み Validation Result との照合を続けます。これらの境界は元の Error metadata を読んでいません。
- 報告（未検証）: 観測: task-workflow-production-continuation.ts:191-202 は保存済み Evaluator input の検証例外を workflow step の cause として扱い、同ファイル:444-456 は Validation PASS 後に input を検証して EVALUATION を発行します。task-transport.ts:227-233, 320-364, 2852-2872 は Evaluator input の固定コードを許可し、Error などの own data property の code を failureCode または causeCode に分類します。したがって、プレーンな Error へ置換するだけでは、この経路の診断が一般化され得ます。
- 報告（未検証）: 観測: evaluator-input-contract.ts:240-299, 376-414, 893-973 は、閉じた record、accessor を実行しない descriptor 読み取り、配列の長さ・キー・要素の検証と snapshot、識別情報・契約・変更セット・scope の照合を行います。awop-04-07-d0-evaluator-input-result-contract.test.ts:475-491, 607-635 は最初の失敗と hostile input の一部を確認します。これらの判定順と分類を維持する必要があります。
- 報告（未検証）: 提案: validation-result-contract.ts:392-508 の方式に沿い、Evaluator input の失敗を { ok: false, code, field? } として返す outcome validator を導入し、成功値と既存の検証順・分類を維持します。公開の throwing wrapper が必要な利用者には固定メッセージの Error を残し、Evaluator Result と acceptance は outcome を既存の外側の固定コードに写像します。内部 helper の制御フロー変更時は、既存の catch による意図的な再分類も再現する必要があります。
- 報告（未検証）: 提案: workflow の直接検証箇所では outcome の失敗を明示的に返し、保存済み input の step 名と input code を transport の failureCode / causeCode に渡します。任意の例外や外部入力を信頼せず、固定コードの許可リスト、descriptor による安全な読み取り、private cause を応答に残さない振る舞いを維持します。
- 報告（未検証）: 提案: 対象テストでは各分類と最初の field、埋め込み input と acceptance の外側への写像、Validation PASS 後と保存済み input 再検証時の workflow 診断、accessor・revoked proxy・配列の変化・余分なキー・不正な metadata getter を重点確認します。正常な snapshot、trace、scope 照合と受理済み receipt の拒否条件も回帰対象です。
- 報告（未検証）: 未解決: read scope 外の直接利用者、Error family の実装、workflow 呼び出し元の全経路、正式要件・ADR・Ticket は確認できません。特に削除する export や throwing wrapper の互換性、および例外を outcome に変える全伝播経路は、実装前に許可された範囲で確認が必要です。

## Follow-up

- 完全な影響判定には、Evaluator input の export と validateEvaluatorInput の全利用箇所、workflow outcome の呼び出し元、および対象の正式要件・Ticket を読み取り範囲に追加してください。
