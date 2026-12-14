# workflow-pin-merged-libraries-1214 実行Summary

- Task: workflow-pin-merged-libraries-1214
- Worker: slot-1
- Attempt: 055e22e5-0c9a-44a0-8abe-af007d6a4e5c
- Outcome: completed
- Execution Repository: workflow
- Updated At: 2026-12-13T18:29:18.025Z

## 実行結果

ProtocolとRepository Mapを指定のマージ済みリビジョンへ更新しました。指定の検証6件はすべて成功し、テストは73件成功、0件失敗、4件除外でした。変更はCargo.tomlとCargo.lockのみで、未ステージです。

## 変更Path

- Cargo.toml
- Cargo.lock

## 検証

- cargo tree --locked --offline --depth 2: 成功。Protocolの直接依存とRepository Map経由の間接依存がともにd069a960に解決され、単一版であることを確認。Repository Mapはbdbda362。
- cargo fmt --all -- --check: 成功。フォーマット差分なし。
- cargo clippy --all-targets --locked --offline -- -D warnings: 成功。警告なし。
- cargo test --locked --offline: 成功。単体テスト73件成功、0件失敗、2件除外。receipt_databaseは2件除外。ドキュメントテスト0件。除外4件はいずれも専用PostgreSQL環境を必要とする既存テスト。
- cargo build --locked --offline: 成功。awop-workflowのdevビルド完了。
- git diff --check: 成功。空白エラーなし。
- git status --short --untracked-files=all: 開始時は差分なし。終了時はCargo.lockとCargo.tomlの未ステージ変更のみ。ステージ済み変更と未追跡ファイルなし。

## Findings

- 報告（未検証）: 開始時のブランチはci/standalone-library、HEADは6b184d91e0e7ae466feb36d479928a3467a59f17で指定と一致。
- 報告（未検証）: Cargo.tomlのrevとCargo.lockのsource内のrev・解決IDは、Protocolがd069a960f0ab212db23508f40eb27893d6e5f29e、Repository Mapがbdbda3622c0be6d8be62f81746a4a1814b1690c5で完全一致。
- 報告（未検証）: 差分は2ファイルの4行置換のみ。その他の依存、実装、テスト、CIに変更なし。コミット、プッシュ、外部接続、DB接続は実施していません。

## Follow-up

- なし
