# AWOP-02-01-D1 Rust Control PlaneのOAuth応答とJSONの末尾空白

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-05T01:15:05Z

## 実行結果

旧版が受理するOAuth本人情報のうち、1 MiBの上限を超える部分がJSONの末尾空白だけの場合を受理する。分割受信でも記憶する本文は1 MiBまでに抑え、その先の空白以外のバイトと、不完全なJSONを拒否する。

## 変更Path

- `crates/awop-control-plane/src/oauth_login.rs`

## 検証

- `cargo test --locked --offline -j 2 -p awop-control-plane --lib --no-run` でビルドし、テストバイナリを `oauth` で絞って5件が成功した。末尾空白が複数チャンクにまたがる場合の本人IDの読取り、余分な値とJSON内部で途切れた入力の拒否を確認した。初回のビルドは既存のエラー型に `Debug` を要求する試験記述で失敗したため、成功を直接検査する記述に直した。
- 合成入力を旧版で使うNodeのJSONパーサーに渡し、末尾空白のある本人情報を受理し、余分な値を拒否することを照合した。`git diff --check` が成功した。

## Findings

- [OAuthと数値Identity](../../../../02-project-access/tickets/AWOP-02-01-D1-github-oauth-identity.md)の既存応答処理に適用した。同じデコーダーを本人情報とトークン応答で使用する。
- GitHubへの接続、実アカウントのログイン、Stagingの配布版は今回未検証。

## Follow-up

- 配布版で既存のGitHubログイン経路を確認する。
