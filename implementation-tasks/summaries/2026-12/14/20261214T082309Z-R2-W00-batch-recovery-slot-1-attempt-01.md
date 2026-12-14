# R2-W00-batch-recovery 実行Summary

- Task: R2-W00-batch-recovery
- Worker: slot-1
- Attempt: f9faac6d-6f18-4a05-bfd9-cbc6fac37639
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-12-14T08:23:09.651Z

## 実行結果

一括再解析の開始要求にWebが送信前に生成・保持するbatchIdを必須化しました。RustとTypeScriptの開始応答・状態照会で、元の要求とProject、batchId、対象集合が一致することを検証します。応答喪失時の照会、再送抑止、競合判定、ダイジェスト計算規則を公開契約に明記しました。指定の検証6件はすべて成功し、先行差分を保全しました。

## 変更Path

- openapi/browser-map.yaml
- schemas/browser/map.schema.json
- schemas/common/result-event.schema.json
- browser-api/baseline-analysis.ts
- crates/awop-protocol/src/rules/browser/baseline_analysis.rs
- crates/awop-protocol/tests/conformance.rs
- conformance/v1/baseline-analysis.json
- conformance/v1/verify-common.mts
- bindings/typescript/src/generated/browser.ts
- bindings/typescript/src/generated/runner.ts
- bindings/typescript/src/generated/schemas.ts
- bindings/typescript/src/generated/validators.ts
- crates/awop-protocol/src/wire/dto/browser_map.rs
- crates/awop-protocol/src/wire/dto/common_result_event.rs
- contract-revision.json

## 検証

- cargo run -p xtask --locked --offline -- contracts generate: 成功。両言語の契約を再生成。runner_taskの同名スキーマに関する警告あり。
- node --experimental-strip-types tools/contracts/contract-revision.mts . write: 成功。specificationDigestをc5ec1270c031467b9913f62b6eb91d60929185d7abd1a94df30b13d246032756に更新。
- cargo run -p xtask --locked --offline -- contracts verify --scope all: 成功。Rust生成物38件とTypeScript生成物4件の再現性を確認。Rust単体42件、適合試験6件、別途実行されたwire往復試験1件が合格。共有解析例57件、予約照合6件、ダイジェスト3種を両言語で確認。
- npm run typecheck: 成功。公開型と契約ツールの型検査に合格。
- npm run test:types: 成功。公開APIの型契約検査に合格。
- git diff --check: 成功。未追跡の担当3ファイルも末尾空白なし。

## Findings

- 報告（未検証）: 未リリースの一括状態照会validatorは、第3引数にbatchId単体から元の開始要求全体を渡す形へ変更しました。HTTPのbatchIdクエリと独立解析の呼び出し方は維持しています。
- 報告（未検証）: 一括予約のダイジェストはbatchId文字列、[projectId, sortedRepositoryIds]、[projectId, batchId, sortedRepositoryIds]を対象とし、IDはASCII昇順で正規化します。共通の形状とTaskの解釈は維持しました。
- 報告（未検証）: Browser API v2、Runner API v1、既存のパッケージ版を維持しました。変更パスは作業前後の内容比較で確認した15ファイルです。
- 報告（未検証）: 検証は公開契約と合成データの範囲です。実DBの予約件数、認可・復元世代の実行時判定、通信断後のWeb動作は今回の対象外です。

## Follow-up

- AWOP-17-15-C2・C3・C5で、送信前の要求保持、応答喪失後の元予約取得、二重予約防止、別人・権限失効・復元世代違いの拒否を利用側と実DBで確認してください。
