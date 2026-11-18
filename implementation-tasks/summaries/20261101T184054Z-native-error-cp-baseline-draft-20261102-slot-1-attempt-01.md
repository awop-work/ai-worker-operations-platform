# native-error-cp-baseline-draft-20261102 実行Summary

- Task: native-error-cp-baseline-draft-20261102
- Worker: slot-1
- Attempt: 62c14a8e-0933-4f02-bf34-ab9b076d878b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T18:40:54.120Z

## 実行結果

Baseline Map Draft の未使用エラーメタデータと throw 専用 helper を削除し、同じ固定メッセージを持つ Error の直接 throw に置き換えた。既存テストは拒否と機密情報を含まないメッセージを検証するよう更新した。Protocol の解決不備により実行時検証と型検査は完了していない。

## 変更Path

- src/control-server/analysis/baseline-map-draft.ts
- tests/unit/awop-08-03-change-set-draft.test.ts
- tests/unit/awop-08-04-initial-baseline-server-contract.test.ts
- tests/unit/awop-04-13-initial-impact-baseline.test.ts

## 検証

- node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-08-03-change-set-draft.test.ts tests/unit/awop-08-04-initial-baseline-server-contract.test.ts tests/unit/awop-04-13-initial-impact-baseline.test.ts: 失敗。インストール済み Protocol の runner-api が exports に存在せず、他の2ファイルはソース直接実行時に alias を解決できなかった。テスト本体は未実行。
- npm run typecheck:web:run: 失敗。Protocol の common、runner-api などを解決できず、他の型エラーも出力された。
- npm run typecheck:repository-remaining: 失敗。Protocol の公開サブパスを解決できず、他の型エラーも出力された。
- npm run typecheck:control-plane-tests: 長時間終了しなかったため中断。結果未確認。
- npx --no-install eslint src/control-server/analysis/baseline-map-draft.ts tests/unit/awop-08-03-change-set-draft.test.ts tests/unit/awop-08-04-initial-baseline-server-contract.test.ts tests/unit/awop-04-13-initial-impact-baseline.test.ts: 成功。警告なし。
- git diff --check: 成功。

## Findings

- 報告（未検証）: 本番参照検索では BaselineMapDraftError の名前、コード、field、identity の消費は見つからなかった。ライフサイクルと repository 入力は固定分類へ変換し、projection は invariant failure、route は null、Runner の重複比較は false に変換する。Runner ingress の直接呼び出しから伝播した例外は transport の汎用 unknown 分類になる。
- 報告（未検証）: Protocol の proposal parser 自体が投げる例外は従来どおり伝播する。今回その分類を変更していないが、依存未解決のため実行時の確認はできていない。
- 報告（未検証）: 既存差分を維持し、旧エラー識別子と呼び出しの残存を src と tests で検索して該当なし。対象実装は既存の解析処理を維持するため分割せず、新規ファイルや依存を追加していない。
- 報告（未検証）: 最終 SHA-256: src/control-server/analysis/baseline-map-draft.ts ed833253e05f804520d5691681683a5712a61f26483c65bcd5bf96ca35149ddd
- 報告（未検証）: 最終 SHA-256: tests/unit/awop-08-03-change-set-draft.test.ts 13f63048cec11f34eea59abdc9e62acd5ac4a49e1f53d150a676c970bb5de2c9
- 報告（未検証）: 最終 SHA-256: tests/unit/awop-08-04-initial-baseline-server-contract.test.ts f835595196084085ea28102a61cbca4eaf5e7eaa89949aef20f7d667e1c69859
- 報告（未検証）: 最終 SHA-256: tests/unit/awop-04-13-initial-impact-baseline.test.ts cfbd1d6806c56b44876dad0b54fd95c3cdeeb298f78451897ec4425a62287393

## Follow-up

- Coordinator の最終 snapshot で解決済み Protocol を使用し、対象3テストと関連する型検査を再実行してください。
