# decision-fix-cp-request-intake-bindings 実行Summary

- Task: decision-fix-cp-request-intake-bindings
- Worker: slot-1
- Attempt: 1e161eb8-9c41-4672-84a8-ba707b3bec9a
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-27T11:02:43.047Z

## 実行結果

Request intake result の相関判定を Project・Requester、Request version、Request identity、operation に整理し、Membership・権限と Runner binding の判定を分離しました。既存の評価順序、短絡、拒否コード、権限マトリクスの評価位置を維持し、question/answer guard は変更していません。

## 変更Path

- src/control-server/request/request-intake-result-ingress.ts

## 検証

- ./node_modules/.bin/tsc -p tsconfig.intake-validation.json --noEmitOnError: 成功。一時コピーで既存の strict 設定を継承し、対象の2ユニットスイートとその依存を型検査・コンパイル。現行 Protocol のローカルコピーを先にビルドして使用。
- JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --test dist/control-plane-tests/tests/unit/request-intake-result-ingress.test.js dist/control-plane-tests/tests/unit/request-intake-context.test.js: 成功: 16 pass、0 fail、0 skip。コンパイル後に既存の import alias 変換を実行。
- ./node_modules/.bin/eslint src/control-server/request/request-intake-result-ingress.ts: 成功。一時コピーで実行。
- git diff --check: 成功。
- ./node_modules/.bin/tsc -p tsconfig.control-plane-tests.json --noEmitOnError: 全テスト対象のコンパイルは完了前に中断。対象を絞った strict コンパイルは別途成功。

## Findings

- 報告（未検証）: 既存の実 DB テストには Membership・権限失効、Request version、所有者、並行更新のケースがあります。今回の変更は既存条件の整理であり、具体的な動作変更を伴わないためテストは追加していません。
- 報告（未検証）: 実 DB とブラウザーは契約に従い未実行です。直接の全組み合わせや評価順序はテストで網羅されておらず、元の条件式との照合によって確認しました。
- 報告（未検証）: SHA-256: source ebf5ed118d62c81d3e862f667c279f13e4a157217be82af2dd09b394807167d1; ingress unit ab6b01436cc137d79a4527c57724c69b5ccd7829f573c1c64deaca611b81cd36; context unit c8a6018bec0cb60c9319ebbd01d888e7007f76121868c7537071c554409338ed; integration 59196cf7d90ca830b3dd7a8304c27f6f6831a9fa730448bb17f4a824bf28f43c。
- 報告（未検証）: SHA-256: test tsconfig 503c686392814096b746c7ba1b822705741280153e08f79c9bd8542bca5ceb38; 一時検証 tsconfig 51126ec80561f3f9ecf23a19ec2e1c88849451f54910277011355a83bf262a1a; package.json af1d55101c36d1c3ec71d9ce26915738321d55030f4d493468f6bc376456d751; package-lock.json bb1c1f6b145c1f03d371a3bf0197c1be8ebeb1309cd1416fbea9d37aa0e48ac1。
- 報告（未検証）: Protocol HEAD f438ecee2a4c303a49b51d36d91e5fccf145451b。現行ローカル Protocol の package.json に既存差分があり、コピーした内容の SHA-256 は 7195066a4ba4d9972c03495814f3a65ef8e57e679c51fa7a4eb2cdb2132fb31d。
- 報告（未検証）: 対象ファイル全体と呼び出し経路を確認し、今回の整理によって不要になった旧経路はありません。既存差分は保持しました。

## Follow-up

- Coordinator は全ソース変更後に実 DB Request intake suite と最終ブラウザーチェックを実行してください。
