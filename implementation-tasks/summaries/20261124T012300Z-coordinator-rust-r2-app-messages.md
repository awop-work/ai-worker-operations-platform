# Runner R2 App 入口と Session メッセージの互換検証

- Worker: Coordinator
- Attempt: ローカル独立検証
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-24T01:23:00Z

## 実行結果

基準版の Runner `84ab9b88` と固定 Protocol `a716dbb4` を根拠に、App の入出力と Session メッセージを受け入れた。

## 変更Path

- 独立検証による製品変更なし。

## 検証

- App は旧版との8ケースで出力と終了コードが一致。登録、標準入力の構文・サイズ違反、サービス開始失敗、Repository 設定後の手動 PAUSED を確認。指定した登録と異なる内容が保存されていた場合は、POST せず `REGISTRATION_CHANGED` を返した。
- Rust の合成 HTTPS で通常の Heartbeat と実行に紐づく Lease を確認。旧版の Lease と同じ JSON キー順でダイジェストを計算し、同じ本文を送った。204 応答、認証拒否、古い Session、再試行、送信前の Credential 不可と中断、受信した command の検証を確認。
- 担当モジュールの固定依存でのコンパイルと書式を確認した。Repository Setup trait の書式の折り返しは起動統合の契約に記録した。

## Findings

- App の現行候補 `d2b07a30`、Session メッセージの現行候補 `5630d494` と Worker の完成報告を照合した。
- 実環境の資格情報や配布はこの検証の対象外。起動統合では既存の保存形式と合成 Keychain を用いる。

## Follow-up

- 受け入れた App と Session メッセージを既存登録で起動する経路に接続する。
