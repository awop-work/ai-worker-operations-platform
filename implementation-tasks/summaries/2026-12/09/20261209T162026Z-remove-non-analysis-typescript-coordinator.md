# 解析以外のTypeScriptを除去

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `spec`, `runner`
- Updated At: 2026-12-09T16:20:26Z

## 実行結果

[直前の整理](./20261209T161451Z-typescript-test-cleanup-coordinator.md)で残ったTypeScript 12ファイルを削除した。`spec` では模擬ホストテスト1ファイルと専用設定・依存を削除し、配布前テストを `awop-ops` に統一した。`runner` では境界統合テスト3ファイルとそのTypeScriptフィクスチャ8ファイルを削除し、CIとテスト設定を解析器・ネイティブ画面試験に合わせた。

ソース一覧で `spec` と `control-plane` はTypeScriptが0ファイル、`runner` は解析器2ファイルと解析テスト1ファイルと確認した。Runnerの画面試験のSwiftファイルは直前の移植で追加したもの。

## 検証

- `spec`: `npm run test:deployment` でRust 33件成功。`npm run check:deployment` はStaging・Productionの設定検証に成功。
- `runner`: `npm run typecheck`、`npm test` で解析5件・画面8件、`cargo test --locked --workspace -- --test-threads=1` でRust 378件成功。Rustの既定の除外は7件。
- 両リポジトリで `git diff --check` と更新したCIのYAML構文検査に成功。変更は未コミット。

## 検証範囲の変更

旧模擬ホストの配布・復旧73件と、旧macOS資格情報・実行・VM境界54件の検証をCIから削除した。実ホストへの配布、署名済みApp、実VMの検証は今回実施していない。
