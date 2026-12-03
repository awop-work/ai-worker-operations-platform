# verify-pairing-lifecycle-dec03ak 実行Summary

- Task: verify-pairing-lifecycle-dec03ak
- Worker: slot-1
- Attempt: 8b95df87-195e-4159-9d49-106d74374372
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T09:26:20.902Z

## 実行結果

指定コマンドで固定済みデータを検算した。解除5条件10試行、未到達4試行、旧DB試験5件を確認。再認証48試行は旧実装・RustともHTTP 200が2件、401が2件、503が44件で、成功2件および消費済みコードの再使用拒否2件の有効資格数はいずれも1。

## 変更Path

- なし

## 検証

- python3 [local path omitted] 終了コード0。解除、未到達、旧DB試験および再認証の集計を確認。

## Findings

- なし

## Follow-up

- なし
