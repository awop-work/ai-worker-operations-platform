# g2-retire-control-plane-next-build 実行Summary

- Task: g2-retire-control-plane-next-build
- Worker: slot-1
- Attempt: 456159a4-67ba-4855-9e3b-28e6f0f5c416
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T18:21:36.687Z

## 実行結果

隔離コピーから旧 Next.js ビルド入口と専用設定を撤去しました。既存の alias、compiler options、依存、health と共通設定の検査は維持しました。

## 変更Path

- package.json
- next.config.ts
- tsconfig.json
- tests/unit/runtime-configuration.test.ts

## 検証

- node -e 'JSON.parse(require('\''node:fs'\'').readFileSync('\''package.json'\'','\''utf8'\''));JSON.parse(require('\''node:fs'\'').readFileSync('\''tsconfig.json'\'','\''utf8'\''))': 成功。両 JSON を解析できました。
- rg -n 'build:web|next.config.ts|\.next/(dev/)?types|next-env.d.ts' package.json tsconfig.json tests/unit .github/workflows: 一致なし。検索終了コード 1。
- git diff --no-index --check /dev/null tests/unit/runtime-configuration.test.ts: 空白エラーの出力なし。ファイル差分を示す終了コード 1。

## Findings

- 報告（未検証）: Rust の APP_BASE_URL 検証は crates/awop-control-plane/src/config.rs の app_origin と accepts_legacy_http_origins_and_preserves_configuration_errors にあり、main.rs で実行時条件も確認しています。
- 報告（未検証）: 隔離コピーは Git リポジトリではなく、指定 tree ID を登録済みリポジトリで git show により比較する試行も失敗したため、コピー全体と候補 tree の一致は独立に検証できませんでした。

## Follow-up

- なし
