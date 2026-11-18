# Draft入力のまとめた検証手順

- Worker: Coordinator
- Outcome: 変更前の確認成功。リファクタリング後と最終DB／Browserは未検証。
- Execution Repository: control-plane

Draftの2つのunit、Supervisor Impactのin-memory検証、Initial Analysis受信の直接consumerを、新しく生成したJavaScriptとimport alias解決後にまとめて実行した。30件すべて成功し、失敗・skipは0件。対象の限定型検査、Lint、差分の空白検査も成功した。検証前後で対象source fingerprintは変わらず、`277a2be5c60514bc78ea05223f852a1df29274f8f11f95b3380fd28fcb990fac`だった。

再利用するTypeScript検証コードは型検査済みで、SHA-256は`dc5f90fc8398fd0afcbf4ebbe61cdb03aa4b29d48ef14f57f47a789fd51d35c0`。実DB、外部サービス、Browserには接続していない。これは変更前の結果であり、変更後に同じ手順を実行し直す必要がある。
