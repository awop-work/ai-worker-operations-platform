# Runner Rust 移植 R2 Keychain アダプターと HTTP 調査

- Worker: Coordinator
- Attempt: Keychain 受入と HTTP の依存確認
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-23T18:50:00Z

## 実行結果

Keychain アダプターを受け入れた。現行の固定 Swift bridge と同じ App Bundle 内の配置を使用し、Runner ID／所有者／origin が一致した credential 操作だけを通す。R2 の実機通信と Credential 更新は後続。

HTTP の旧実装が配布時に Node `--use-system-ca` を使い、操作ごとに HTTPS・redirect・送達結果の判断が異なることを確認した。追加取得なしで reqwest 0.12.28、Tokio 1.53.1、native CA 取得候補の rustls-native-certs 0.7.3 をオフラインビルドできた。

## 変更Path

- `crates/awop-runner/src/identity/credential.rs` とモジュールの export

## 検証

- macOS arm64／Rust 1.99.1 の一時 App Bundle で、`Contents/MacOS` と `Contents/Resources` 配下の実行ファイルから同じ固定 helper を実行した。stdin の入力、空環境、引数なしを確認し、Bundle 外を拒否した。
- 旧 Credential contract・fake store 17件、Credential lifecycle 59件、HTTP の3 unit suite 125件が旧 TypeScript 基準で成功。
- 依存だけの試験と現行 Runner workspace の隔離コピーで `cargo +stable check --offline` が成功。実 CA やサービスへの接続は後続の検証範囲。

## Findings

- 旧 JS の相対パスを Rust 実行ファイルに流用すると Bundle の外を指した。修正後は同じ `.app/Contents` から固定位置を解決する。
- native roots 機能が要求した rustls-native-certs 0.8.4 は現在のローカルキャッシュに存在しなかった。manual roots と 0.7.3 の組で現行 workspace までビルドした。配布版における CA の同等性は引き続き検証が必要。

## Follow-up

- HTTP クライアントの実装、Credential lifecycle、Session、受領意思をつなぐ。
- 署名済み Data Protection Keychain と実際の App 更新を R8 のゲートで確認する。

## 関連記録

- [Keychain 最終実行Summary](./20261123T184630Z-rust-r2-runner-keychain-slot-1-attempt-02.md)
- [HTTP／TLS 初回調査](./20261123T183337Z-rust-r2-runner-http-tls-investigation-slot-1-attempt-01.md)
