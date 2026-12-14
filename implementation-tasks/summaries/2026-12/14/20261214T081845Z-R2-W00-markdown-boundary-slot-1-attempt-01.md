# R2-W00-markdown-boundary 実行Summary

- Task: R2-W00-markdown-boundary
- Worker: slot-1
- Attempt: e7442bfa-351d-4477-8dd2-d5048de64b70
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-12-14T08:18:45.779Z

## 実行結果

Markdown候補の共有スキーマを修正し、引用符や区切り直後のローカル絶対パスをWeb・CLIのプレビューと訂正で拒否するようにしました。共有適合例を8件追加し、生成物と契約リビジョンを更新しました。候補・版の識別、承認条件、入力元の責務は変更していません。

## 変更Path

- schemas/browser/request.schema.json
- conformance/v1/markdown-candidates.json
- bindings/typescript/src/generated/browser.ts
- bindings/typescript/src/generated/runner.ts
- bindings/typescript/src/generated/schemas.ts
- bindings/typescript/src/generated/validators.ts
- crates/awop-protocol/src/wire/dto/browser_request.rs
- crates/awop-protocol/src/wire/dto/runner_request_intake.rs
- contract-revision.json

## 検証

- cargo run -p xtask --locked --offline -- contracts generate: 成功。Rust・TypeScript生成物を更新。既存のtask.schema名称重複警告あり。
- node --experimental-strip-types tools/contracts/contract-revision.mts . write: 成功。契約ダイジェストを8c3569101826cdd37944955344d9869458c235e987ec42950f7d5ff4029e9b34に更新。
- cargo run -p xtask --locked --offline -- contracts verify --scope all: 成功。Rust単体42件、適合6件、別実行の往復試験1件が合格。TypeScriptで各入口53件のMarkdown適合例が合格。Rust生成物38件、TypeScript生成物4件の再生成一致を確認。
- npm run typecheck: 成功。
- npm run test:types: 成功。
- git diff --check: 成功。未追跡の適合例も末尾空白なし。
- npm test: 257件合格、失敗・スキップなし。
- npm pack --dry-run --ignore-scripts: 成功。97ファイルに公開entrypoint、生成validator、契約リビジョンを確認。
- node --experimental-strip-types --input-type=module -e （生成validatorの合成入力比較）: 修正前にMac・Linuxの引用符付きパスの通過を両入口で再現。修正後は21種類の区切り、12種類の入力、両入口と両操作の計1008件が期待どおり。
- shasum -a 256 （作業前後の対象ファイル比較）: 258ファイルを照合し、報告した9ファイルだけに変更を確認。

## Findings

- 報告（未検証）: 引用符の列挙を、Unicodeの文字・結合記号・数字とパスに使用する記号を考慮した境界判定に変更しました。HTTPSのフラグメント付きURLや相対パスの許可も確認しました。
- 報告（未検証）: 自由文に区切りなく続く独自ルートは相対パスと完全には区別できません。入力元で絶対パスを除去する責務を維持し、この限界を共有スキーマに明記しました。
- 報告（未検証）: 検証対象はProtocol内の共有契約です。利用側リポジトリおよび実環境には接続・変更していません。

## Follow-up

- なし
