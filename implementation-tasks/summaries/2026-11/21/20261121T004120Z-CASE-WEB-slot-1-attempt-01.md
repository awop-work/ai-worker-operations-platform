# CASE-WEB 実行Summary

- Task: CASE-WEB
- Worker: slot-1
- Attempt: 06ff7717-c981-41fc-81d1-e9030670366b
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-11-21T00:41:20.742Z

## 実行結果

Map と 409 の重複観測を整理し、Request 作成・会話・承認の各 endpoint に汎用 CONFLICT と reason なしの観測を残した。Task ナビゲーションの対象テストは、label、active、keyboard の観測が既存テスト間に分散しているため維持した。個別候補の case ID は提供された契約に含まれず、6候補の移管先 ID を特定できないため報告は未完了。

## 変更Path

- tests/project-maps/api.test.ts
- tests/request-center/api.test.ts
- tests/request-contract-approval.test.ts

## 検証

- npm run typecheck: 成功
- git diff --check: 成功
- node node_modules/typescript/bin/tsc -p tsconfig.test.json: 既存 dist-test を退避したクリーン出力で成功
- node node_modules/typescript/bin/tsc -p tsconfig.test-render.json: 成功
- node --loader ./dist-test/tests/project-dashboard/render-loader.js --test dist-test/tests/project-maps/api.test.js dist-test/tests/project-maps/logic.test.js dist-test/tests/request-center/api.test.js dist-test/tests/request-contract-approval.test.js dist-test/tests/task-creation-navigation.test.js dist-test/tests/console-navigation/navigation.render.test.js dist-test/tests/console-navigation/sidebar.interaction.test.js: 90件成功、失敗0件。Node の experimental-loader 警告あり
- npx eslint tests/project-maps/api.test.ts tests/request-center/api.test.ts tests/request-contract-approval.test.ts tests/task-creation-navigation.test.ts: 成功。既存コードに未使用型引数の警告3件

## Findings

- 報告（未検証）: Map parser の既存ケースは nested Runner の undefined、null、別 Runner を拒否し、API ケースは欠落時の INVALID_RESPONSE への変換を維持する。
- 報告（未検証）: 409 は作成、会話、承認それぞれの公開結果 CONFLICT と reason なしを維持した。承認では stale と推定しない観測を維持した。
- 報告（未検証）: Task リンクの既存 navigation テストは active、表示 label、キーボード到達性、および Request リンクを表示しない条件を観測する。対象テストも存続する。
- 報告（未検証）: 同一 snapshot の全体 CI は契約どおり PR 側へ分担し、実行していない。

## Follow-up

- 開始時の6候補それぞれの case ID と計画上の移管先 ID を提示してください。提供された契約には個別 ID が含まれていないため、対応表と既存 Gate の個別報告を完成できません。
