# native-error-project-scope-fix-review-20261103 実行Summary

- Task: native-error-project-scope-fix-review-20261103
- Worker: slot-1
- Attempt: 546a1292-0344-4a5c-be49-e7feeb17ab74
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T02:12:21.657Z

## 実行結果

候補は未発行の Project Context を save と両 read で repository の scope denial に戻しているが、未信頼 getter が business error category を選択できる経路が残る。全 consumer の影響調査は完了していない。

## 変更Path

- なし

## 検証

- 読み取り専用の差分・ソース確認: 候補の2つの production file と baseline.json に列挙された4つの test file を live source と比較した。テスト、DB、API、外部接続は実行していない。
- Coordinator の既報: 現候補に対する web typecheck とローカルテスト54件の成功は依頼文による報告であり、このレビューでは再実行していない。

## Findings

- 報告（未検証）: [P1] 候補の src/control-server/persistence/specification-intent-review-repository.ts:404 と :992 では、正規の context と正常な runnerId・restoreGeneration を渡した後、requesterUserId getter が任意の repository error code を持つ Error を throw すると、preserveValidationError (:92) がその code を信用して再送出する。src/control-server/request/request-plan-control.ts:983 はその code を business outcome に変換する。両 read でも候補の :973 で requestId または operationId getter の例外がそのまま外へ伝播する。context getter 自体は固定の input-invalid に変換されるが、他の getter を含めた受入条件は満たしていない。入力の読み取り失敗を固定の input-invalid に変換し、偽装 code を持つ getter を save と両 read で検証することを提案する。
- 報告（未検証）: 候補の project-context.ts は発行済み token の WeakSet 判定、凍結された context、Project ID の比較を維持する。通常の scope 拒否は固定 message と固定 cause であり、対象 Project ID を含めない。候補の specification-intent-review-repository.ts:386 と :959 は未発行 context を直接 repository scope denial に変換し、例外の cause から分類しない。追加テストは save と両 read について未発行 context、ID 非表示、DB 未到達を確認している。
- 報告（未検証）: 挙動変更として project-context の拒否 metadata は error.code から error.cause に移り、custom error の factory と判定関数が削除される。列挙された直接の test consumer は更新されている。PROJECT_SCOPE_ERROR_CODE を共有する authorization と change-set ingress の定数は別の用途であり、文字列自体は変わらない。
- 報告（未検証）: スコープ内には Project Context helper の利用箇所と error metadata の判定箇所が多数あり、検索だけでは間接 consumer を含む全経路の影響を確認できなかった。したがって、他に挙動変更がないとは結論できない。

## Follow-up

- 未信頼 getter の偽装 error に対する修正と、save・readByOperation・readByRequest の回帰テストを確認する。
- 残る Project Context helper の例外伝播先と error metadata consumer を、production wiring を含めて追跡する。
- 専用 Test DB と実 API で、未発行・異 Project context の拒否、Project ID 非開示、保存されないこと、および API の拒否 mapping を検証する。
