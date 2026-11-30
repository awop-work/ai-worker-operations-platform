# rust-p5-typescript-package 実行Summary

- Task: rust-p5-typescript-package
- Worker: slot-2
- Attempt: bef1b53f-ccd8-421f-9736-9f2b2500884c
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-23T04:21:41.980Z

## 実行結果

P4のSchemaとOpenAPIから生成した型・構造validatorを、既存12入口を維持したまま @awop/protocol/wire に接続した。既存の意味検証と公開エラーを担うparserは変更していない。固定旧版とのP1比較は未実施のため、互換性の受入判定には至っていない。

## 変更Path

- package.json
- package-lock.json
- tsconfig.json
- bindings/typescript/src/index.ts
- bindings/typescript/src/generated/browser.ts
- bindings/typescript/src/generated/runner.ts
- bindings/typescript/src/generated/schemas.ts
- bindings/typescript/src/generated/validators.ts
- bindings/typescript/tests/conformance.test.ts

## 検証

- npm run typecheck: 成功。生成validator本体には生成器が付けた @ts-nocheck がある。
- git diff --check: 成功。
- node --experimental-strip-types tools/contracts/generate-typescript.mts: 成功。同名Schemaの名称変更に関する警告が1件出力された。
- node --experimental-strip-types tools/contracts/generate-typescript.mts [local path omitted] 成功。生成した4ファイルは作業ディレクトリの生成結果と差分なし。
- npm test: 既存255件が成功。その後、追加した生成validatorテストをtestスクリプトに含めた。
- node --test --experimental-strip-types bindings/typescript/tests/conformance.test.ts: 成功。438 validatorの公開、代表的な削除要求の受理・拒否、入力の非変更を確認。初回は件数を473と誤認して失敗し、438に訂正後に成功した。
- npm pack --dry-run: 成功。既存入口とwire入口の配布ファイルを確認。展開サイズは約19.2 MB。
- node --test dist-test/tests/project-settings/api.test.js dist-test/tests/request-contract-approval/scope.integration.test.js: Webの既存ビルド済みfixtureでProject Settingsの30件は成功。scope integrationは必要なloaderを指定しなかったためモジュール解決に失敗した。
- node --loader ./dist-test/tests/project-dashboard/render-loader.js --test dist-test/tests/request-contract-approval/scope.integration.test.js: Webの既存ビルド済みfixtureで36件成功。

## Findings

- 報告（未検証）: 生成validatorはSchemaの構造検証であり、削除結果の要求との対応、参照範囲、UTF-16長などの意味規則や既存の公開診断は既存parserが担う。
- 報告（未検証）: Webのfixtureは既存のdist-testと旧固定依存を使ったため、現在のWebソースを再ビルドした検証ではない。
- 報告（未検証）: Ajv 8.20.0はローカルnpmキャッシュからオフラインで追加した。

## Follow-up

- 固定旧版11c5bc6とのP1 probe比較と、必要なConsumer側の型検査を実施して互換性を確認する。
- 最終統合時に、更新後のtestスクリプトによる全体検証と、Webの現行ソースからの対象fixture検証を行う。
