# AWOP-09-19-C25 Task付き初期解析データの生成経路を確認

- Worker: coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-05T03:18:35Z

## 実行結果

移植比較で見つかったTask付きの初期解析結果の差を修正対象から除外した。旧版の保存行にTask IDとRepository–Runner紐付けIDを同時に注入した試験では挙動差が出た。通常の発行・移行経路がその組み合わせを作る根拠は確認できなかった。

## 変更Path

- なし

## 検証

- 手動開始の変更履歴 `826c298`、`5827b80`、`e093d39`、固定比較版 `26d9455` で、入力許可項目と実際の呼出し引数を照合した。Task IDを渡す版はなかった。
- 自動開始の `4899441`、`e093d39`、`26d9455` でもTask IDを渡さないことを確認した。
- Migration 17、50、53、旧版の結果・進捗の紐付け照合、DB復元ポートを読み取った。DB書込み、配布済みのデータ調査は未実施。

## Findings

- Migration 53は旧行のRepository–Runner紐付けを補完しない。固定比較版の結果と進捗はその紐付けを必須とする。旧復元処理のDB Snapshot適用にも紐付けを追加する処理は確認できなかった。
- [AWOP-09-19-C25](../../../../09-interface-and-artifacts/tickets/AWOP-09-19-C25-initial-analysis-delivery-protocol.md) は通常Taskなしの初期解析を規定している。旧版が合成行を結果受信で更新できる点は、移植計画の調査記録に残した。

## Follow-up

- 当該の識別子を持つ旧運用データが確認された場合は、その作成経路と内容を根拠に再判定する。
