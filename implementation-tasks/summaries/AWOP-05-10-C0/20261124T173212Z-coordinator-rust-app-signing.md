# Rust の App 署名と公証処理

Runner `84ab9b8` の `packaging/release.ts` を参照し、`xtask/src/{main,sign,signing_identity,verify}.rs` に App 署名と公証の処理を追加した。App、Keychain Bridge、Rust 実行ファイル、Swift Host、VM Host と限定解析用 Node の署名順序と同じ署名チームを確認する。Node の実行例外は既存の JIT 許可だけを使う。公証受理、ステープルと Gatekeeper の確認を完了してからマニフェストを更新する。

- `cargo +stable test --locked --offline -p awop-runner-xtask` は10件成功、1件は既定で除外。模擬の macOS コマンドで順序、権限、公証拒否時にマニフェストが更新されないことを確認した。プロファイル日時の読み取り形式も合成 plist で確認した。
- 実際の Developer ID Application、同じ App ID のプロビジョニングプロファイル、`notarytool` の設定は使用していない。署名済み App と DMG の実機検証、DMG の生成・検証工程の接続、公開用ワークフローの切替は未了。 [署名 identity の担当試行](20261124T172251Z-slot-3-attempt-01.md)
