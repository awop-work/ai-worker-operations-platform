# R2-W00-PR28-contracts 実行Summary

- Task: R2-W00-PR28-contracts
- Worker: slot-1
- Attempt: d6a617d6-1073-4d3d-917d-8798205fac05
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-12-14T08:53:22.824Z

## 実行結果

INITIAL の対象 SHA と命令の基準 SHA の一致を両言語で必須化しました。Runner 名は空名、空白・BOM のみの名前、制御文字を含む名前を拒否します。共有適合例、仕様メモ、生成物と契約ダイジェストを同期し、契約版と依存関係は維持しました。

## 変更Path

- bindings/typescript/src/generated/validators.ts
- conformance/v1/baseline-analysis.json
- conformance/v1/runner-registration.json
- contract-revision.json
- crates/awop-protocol/src/rules/runner/analysis.rs
- crates/awop-protocol/src/wire/dto/browser_auth.rs
- crates/awop-protocol/src/wire/dto/runner_pairing.rs
- runner-api/initial-analysis-transport.ts
- schemas/runner/pairing.schema.json
- spec/rules/runner.md

## 検証

- cargo test -p awop-protocol --locked --offline --test conformance -- runner_registration baseline_analysis_contracts: 修正前に2件とも失敗。正しく対応する evidence を伴う対象 SHA 不一致と、NUL 混在名の誤受理を再現。
- node --experimental-strip-types --input-type=module -e （公開 API と共有適合例の修正前後比較）: 修正前は SHA 不一致2例と制御文字混在7例を誤受理。修正後は SHA 照合4例と登録要求24例がすべて期待どおり。
- cargo run -p xtask --locked --offline -- contracts generate: 成功。Rust と TypeScript の生成物を同期。
- node --experimental-strip-types tools/contracts/contract-revision.mts . write: 成功。specificationDigest のみ更新。
- cargo run -p xtask --locked --offline -- contracts verify --scope all: 成功。Rust 38ファイル、TypeScript 4ファイルの再生成結果が一致。Rust 単体42件、適合試験6件、別実行の往復試験1件が合格。両言語で共有解析60例と登録・改名・置き換えの適合例を確認。
- npm run typecheck: 成功。公開型と契約ツールの型検査に合格。
- npm run test:types: 成功。公開 API の型契約検査に合格。
- git diff --check: 成功。空白エラーなし。
- node --experimental-strip-types --input-type=module -e （制御文字と増分解析の追加確認）: 成功。制御文字65種を4位置に配置した260入力を発行・改名・置き換え発行で拒否。通常空白を含む有効名と、基準 SHA と対象 SHA が異なる増分解析の構造を受理。
- npm test: 257件すべて合格。
- npm pack --dry-run --ignore-scripts: 成功。配布対象97ファイルに更新した検証処理、公開型、契約ダイジェストを確認。
- git status --short --untracked-files=all: 担当範囲の10ファイルのみ変更。ステージ済み差分と未追跡ファイルなし。

## Findings

- 報告（未検証）: 生成時に既存の runner_task 同名スキーマ警告がありました。生成結果の再現性に問題はありません。
- 報告（未検証）: 検証は Protocol の公開契約と合成データに限定しました。利用側リポジトリの実行時動作、DB、認可処理は対象外です。

## Follow-up

- なし
