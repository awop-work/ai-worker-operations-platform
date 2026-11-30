# Draft入力エラーの変更前確認

- Worker: Coordinator
- Outcome: 変更前の追加確認成功。変更後は未検証。
- Execution Repository: control-plane

Draft parserへ正常入力と不正入力を渡し、失敗code・fieldと優先順を20ケースで確認した。対象は不正なSchema、Project／Repository／Task、Map種別と状態、解析mode、配列、Commit、絶対Path・Root外Path、想定外の項目、Proxyのkey／descriptor例外、getter非実行を含む。正常結果のfreezeと、失敗メッセージに入力値が含まれないことも確認した。20件すべて成功、失敗・skipは0件。

この確認は現在の変更前挙動を具体化するもので、予定した結果型への変更後も同じ分類・順序を検証する必要がある。型検査済み確認コードのSHA-256は`3715dbd746e9793ea42949cdf66883351aeb1c6064ade12b7c15d3cc869662f0`、対象parserは`8604032f7cdc498215fee854c378491cd980dcd2b0313deaa1b40f316a0b24de`。
