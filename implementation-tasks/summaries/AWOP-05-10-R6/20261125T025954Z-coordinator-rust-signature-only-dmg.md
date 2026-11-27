# AWOP-05-10-R6 Developer ID 署名のみの検証用 DMG

- 2026-11-25 UTC に Coordinator が実行した。旧版 `0.1.31` と区別するため、Rust 版の更新試験用 `0.1.32` App と DMG を前回と同じ Developer ID Application で署名した。署名のコードは既存ツールの使い捨てコピーを使用し、タイムスタンプ送信を無効にした。Apple 公証への送信は行っていない。
- `awop-runner-0.1.32-darwin-arm64-signature-only.dmg` を読み取り専用でマウントし、DMG、App、同梱バイナリの署名とプロビジョニングプロファイル、Node の起動と JIT を確認した。配布マニフェストは `signed: true` と `notarized: false` で一致し、出力ファイルの SHA-256 検証に成功した。
- 成果物はローカル検証用。通常の署名・公証済み配布物の検証やインストールの条件を変更していない。実アカウントのインストールと更新、公開は未実施。
