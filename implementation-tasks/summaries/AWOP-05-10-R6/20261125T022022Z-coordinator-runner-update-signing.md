# AWOP-05-10-R6 更新試験用 App と既存署名素材

- 2026-11-25 UTC に Coordinator がローカルで検証した。前回リリースの `0.1.31` App の署名検証に成功し、同 App の Runner 用プロビジョニングプロファイルが実ログインキーチェーンの有効な Developer ID Application と一致することを確認した。使い捨ての Rust バイナリへの Developer ID 署名と検証にも成功した。タイムスタンプ送信を伴わない局所試験である。
- `cargo build --release --workspace --locked --offline` が成功した。旧版と区別するため、ローカルの更新試験用 App を `0.1.32` として組み立てた。`verify-unsigned`、Swift Host 経由の CLI 起動、合成 HOME での休止起動・二重起動拒否・登録と Journal の保持を確認した。
- ログインキーチェーンと同期キーチェーンで、使用可能な `notarytool` プロファイルを確認できなかった。Apple 公証、署名済み DMG の生成、実 LaunchAgent を使う旧版からの更新は未実施。
