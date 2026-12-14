# map-pin-merged-protocol-1214 実行Summary

- Task: map-pin-merged-protocol-1214
- Worker: slot-1
- Attempt: 042d76b2-d44f-4276-9672-7163d6ea4298
- Outcome: partial
- Execution Repository: repository-map
- Updated At: 2026-12-13T18:19:16.239Z

## 実行結果

awop-protocol の固定先を d069a960f0ab212db23508f40eb27893d6e5f29e に更新しました。指定の検証6件中2件成功、4件失敗、除外0件です。Cargoキャッシュへの展開権限がなく、オフライン検証は未完了です。

## 変更Path

- Cargo.toml
- Cargo.lock

## 検証

- cargo tree --locked --offline --depth 2: 失敗（終了コード101）。Cargoキャッシュ内のチェックアウト作成が拒否されました。権限申請も失敗しました。
- cargo fmt --all -- --check: 成功。整形差分なし。
- cargo clippy --all-targets --locked --offline -- -D warnings: 失敗（終了コード101）。キャッシュへの展開権限不足により解析開始前に停止しました。
- cargo test --locked --offline: 失敗（終了コード101）。依存解決で停止し、テスト実行0件。成功・失敗・除外の内訳は未取得です。
- cargo build --locked --offline: 失敗（終了コード101）。キャッシュへの展開権限不足によりビルド開始前に停止しました。
- git diff --check: 成功。空白エラーなし。

## Findings

- 報告（未検証）: 開始時のブランチは ci/standalone-library、HEAD は 9942edac970c3ec3e3e3d92fbe8092ec54f465cb で、作業ツリーはクリーンでした。
- 報告（未検証）: Cargo.toml の rev と Cargo.lock の source の rev・解決IDは指定SHAに完全一致しています。Cargo.lock の awop-protocol パッケージ定義は1件です。cargo tree による依存関係の確認は未完了です。
- 報告（未検証）: 最終状態は Cargo.toml と Cargo.lock の各1行の変更のみで、両方とも未ステージです。コミット、外部接続、DB接続は行っていません。

## Follow-up

- 既存Cargoキャッシュ内に指定コミットのチェックアウトを展開できる環境で、失敗した tree、clippy、test、build の4コマンドを再実行してください。
