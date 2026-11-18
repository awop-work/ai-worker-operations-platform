# web-preview-browser-contract-fix 実行Summary

- Task: web-preview-browser-contract-fix
- Worker: slot-1
- Attempt: 97d44b8f-7dfc-44d1-80b7-3e402700f7e8
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-10-28T05:19:08.324Z

## 実行結果

Preview settings と Map fixture、現行 UI に合わないブラウザー期待値を更新しました。ブラウザー実行は Coordinator の担当として残っています。

## 変更Path

- tests/preview/fixtures.ts
- tests/preview/browser-smoke.ts

## 検証

- ./node_modules/.bin/tsc --noEmit --strict --skipLibCheck --target ES2022 --module NodeNext --moduleResolution NodeNext --jsx react-jsx tests/preview/fixtures.ts tests/preview/server.ts tests/preview/browser-smoke.ts: 失敗: TypeScript 6 の TS5112。ファイルを直接指定する場合に --ignoreConfig が必要でした。
- ./node_modules/.bin/tsc --ignoreConfig --noEmit --strict --skipLibCheck --target ES2022 --module NodeNext --moduleResolution NodeNext --jsx react-jsx tests/preview/fixtures.ts tests/preview/server.ts tests/preview/browser-smoke.ts: 成功。現在インストールされている Protocol を使用。
- ./node_modules/.bin/eslint tests/preview/fixtures.ts tests/preview/server.ts tests/preview/browser-smoke.ts: 成功。
- git diff --check: 成功。

## Findings

- 報告（未検証）: Settings fixture から本番 serializer が出力しない providers を除去し、Repository 名を serializer が受け付ける形式に修正しました。
- 報告（未検証）: Map fixture には現行 Web parser が必須とする repositoryView がありませんでした。既存の Map テストと下書き fixture に合わせて追加しました。
- 報告（未検証）: 現行 Map UI は下書き表示中、保存済み Map の内容を表示しません。既存の保存済み内容のブラウザー確認は下書き情報とタブ選択の確認に置き換えたため、保存済み Map 内容のブラウザー coverage は残課題です。
- 報告（未検証）: 既存の未コミット変更を保持しました。ブラウザー、DB、ネットワーク、インストールは実行していません。

## Follow-up

- Coordinator の隔離済みブラウザーで全フローを検証し、残る実行時の契約不一致を確認してください。
- 保存済み Map の内容をブラウザーで検証できる、下書きのない preview シナリオを検討してください。
