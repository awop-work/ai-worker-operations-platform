# rust-cp-c2-local-auth 実行Summary

- Task: rust-cp-c2-local-auth
- Worker: slot-1
- Attempt: 74bd8bc4-924c-4189-be29-9cecace5ffd4
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-25T12:01:47.930Z

## 実行結果

オフラインで比較できる HMAC、CSRF、既定ロール権限、Project と Runner Session の一致条件を Rust に実装した。正式な Cargo workspace と hmac 依存を使った統合検証は未完了。

## 変更Path

- crates/awop-control-plane/src/auth.rs

## 検証

- cargo test --workspace --locked --offline: 失敗。リポジトリに Cargo.toml がまだないため起動できなかった。
- cargo test --offline --manifest-path [local path omitted] 一時 crate で3テスト成功。ただし hmac crate がキャッシュになく、一時的な代替実装を使用したため、正式依存との互換性は未検証。
- Node.js による既存 TypeScript の合成ベクトル確認: 4用途の HMAC 固定ベクトルと CSRF の正常・重複 cookie ケースが一致。version 2 の HMAC も確認。
- rustfmt --check --edition 2021 crates/awop-control-plane/src/auth.rs: 成功。
- git diff --check: 成功。未追跡ファイルはこのコマンドの検査対象外。

## Findings

- 報告（未検証）: CSRF は署名付きトークンではなく、cookie と header の一致および Origin の検証を使う。
- 報告（未検証）: Project と Runner の比較 API は、呼び出し元が検証済みの識別子と認証済みの情報を渡すことを前提とする。DB 読み取り、認証、OAuth、本番接続は検証していない。
- 報告（未検証）: 既定権限は可変の権限表の初期値であり、それ自体を認可判定として扱っていない。

## Follow-up

- Coordinator は crate root にモジュールを接続し、正式な依存と lockfile を用いて指定の workspace テストを実行してください。
- 統合時に実際の protocol 型、DB・OAuth・本番接続の境界と照合してください。
