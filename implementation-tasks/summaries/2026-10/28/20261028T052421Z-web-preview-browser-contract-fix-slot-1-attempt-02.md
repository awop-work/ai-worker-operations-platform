# web-preview-browser-contract-fix 実行Summary

- Task: web-preview-browser-contract-fix
- Worker: slot-1
- Attempt: ce6c65ac-2e22-4ad2-8f68-67b1a2fedd66
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-10-28T05:24:21.393Z

## 実行結果

既存の下書きシナリオと差分を維持し、下書きのない CURRENT Map シナリオを追加した。保存済み baseline、codeGraph、impact の表示をそれぞれのパネル内で検証する smoke assertion を追加した。

## 変更Path

- tests/preview/fixtures.ts
- tests/preview/browser-smoke.ts

## 検証

- ./node_modules/.bin/eslint tests/preview/fixtures.ts tests/preview/server.ts tests/preview/browser-smoke.ts: 成功。
- git diff --check: 成功。
- ./node_modules/.bin/tsc -p node_modules/@awop/protocol/tsconfig.json: 分離した作業領域で現行 Protocol ソースをビルドし成功。
- ./node_modules/.bin/tsc -p tsconfig.test.json --noEmit: 分離領域の現行 Protocol に対する strict 型検査が成功。
- ./node_modules/.bin/tsc -p tsconfig.json --noEmit --incremental false: 分離領域の現行 Protocol に対する Web の strict 型検査が成功。
- node --test dist-test/tests/preview/fixtures.test.js: 分離領域で 12 件すべて成功。
- 分離領域で createPreviewFixture と parseProjectMapRead を実行: dashboard の DRAFT_REVIEW・下書きあり、および saved-map の CURRENT・下書きなしを parser が受理した。

## Findings

- 報告（未検証）: 現行 fixture の codeGraph 関係は CONSUMES であり、現行 UI は IMPORTS と CALLS のみをグラフ表示する。そのため保存 ID と依存関係の空表示を検証し、関係線や未確認項目の詳細が表示されるとは扱っていない。
- 報告（未検証）: ブラウザー検証は契約に従い実行していない。

## Follow-up

- Coordinator が指定された分離 Chrome 環境で最終ブラウザー検証を実行する。
