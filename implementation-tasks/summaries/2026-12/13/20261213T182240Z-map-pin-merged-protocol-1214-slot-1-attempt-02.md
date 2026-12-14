# map-pin-merged-protocol-1214 実行Summary

- Task: map-pin-merged-protocol-1214
- Worker: slot-1
- Attempt: 1305d152-2b67-4b86-9333-34b4e4d3f440
- Outcome: completed
- Execution Repository: repository-map
- Updated At: 2026-12-13T18:22:40.739Z

## 実行結果

引継ぎ済みの2行の変更を保持し、指定のオフライン検査6件すべてに成功しました。追加編集、ステージ、コミットは行っていません。

## 変更Path

- Cargo.toml
- Cargo.lock

## 検証

- cargo tree --locked --offline --depth 2: 成功。awop-protocol は指定コミット d069a960f0ab212db23508f40eb27893d6e5f29e の単一版。
- cargo fmt --all -- --check: 成功。書式違反なし。
- cargo clippy --all-targets --locked --offline -- -D warnings: 成功。全ターゲットで警告なし。
- cargo test --locked --offline: 成功。単体テスト9件成功、0件失敗、0件無視、0件除外。ドキュメントテスト0件。
- cargo build --locked --offline: 成功。devプロファイルのビルド完了。
- git diff --check: 成功。差分の空白エラーなし。
- cargo tree --locked --offline -i awop-protocol: 成功。依存元はawop-repository-mapのみ。別版の間接依存なし。
- git status --short --untracked-files=all: 開始時・終了時ともにCargo.lockとCargo.tomlの未ステージ変更のみ。各1行の置換。ステージ済み・未追跡ファイルなし。

## Findings

- 報告（未検証）: ブランチci/standalone-library、HEAD 9942edac970c3ec3e3e3d92fbe8092ec54f465cb を確認。
- 報告（未検証）: Cargo.toml:9のrevとCargo.lock:72のrev・解決IDはすべてd069a960f0ab212db23508f40eb27893d6e5f29eに完全一致。
- 報告（未検証）: 指定検査は6件成功、0件失敗、0件除外。他の依存、機能、テスト、CIに変更なし。

## Follow-up

- なし
