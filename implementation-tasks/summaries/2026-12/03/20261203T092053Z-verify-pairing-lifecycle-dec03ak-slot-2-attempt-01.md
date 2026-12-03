# verify-pairing-lifecycle-dec03ak 実行Summary

- Task: verify-pairing-lifecycle-dec03ak
- Worker: slot-2
- Attempt: 9078e8c5-d913-49c5-92df-3203e09b25ab
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T09:20:53.773Z

## 実行結果

指定コマンドは正常終了し、解除10試行、未到達4試行、旧DB試験5件と再認証48試行の集計を確認した。ただし、出力には旧RustのHTTP状況の詳細と有効資格数が表示されず、それらの受入条件は検証できなかった。

## 変更Path

- なし

## 検証

- python3 [local path omitted] 終了コード0。解除5条件10試行、未到達4試行、旧DB試験5件を確認。再認証48試行は両版とも成功2件、消費済みの再使用拒否2件、利用不可44件と出力。

## Findings

- 報告（未検証）: コマンド出力からは旧Rust HTTP状況の詳細および成功・再使用拒否後の有効資格数1を確認できない。

## Follow-up

- 指定された既存データのうち、HTTP状況と有効資格数を確認できる出力または検証手順を提示してください。
