# Repository Scope Mapの説明文検査

- Worker `coordinator`
- Attempt 手動実行
- Outcome `completed`
- Execution Repository `protocol`
- Updated At 2026-12-04T16:03:48Z

## 実行結果

Repository Scope Mapの説明文に現れたGitHub資格情報の接頭辞を、旧TypeScript契約と同じくRustの共通パーサーで拒否する。既存の機密文字列パターンを呼ぶ前の絞り込みに、欠けていた接頭辞を加えた。

## 変更Path

- `crates/awop-protocol/src/rules/browser/mod.rs`

## 検証

- `cargo test --locked --offline -p awop-protocol --lib -- scope_tests request_intake` は4件成功。Scope Mapの通常入力、合成の接頭辞を含む説明文の拒否、Request Intakeの既存試験を実行した。
- `git diff --check` は成功した。

## Findings

- 旧 `protocol@0f7bd4b:common/repository-scope-assessment.ts` と現行TypeScriptはこの説明文を拒否する。`protocol@eaacd14:crates/awop-protocol/src/rules/browser/mod.rs` の正規表現には既に同じ接頭辞があるが、絞り込みから漏れていた。`crates/awop-protocol/src/rules/runner/request_intake.rs` のv3入力検査もこのパーサーを呼ぶ。[レビュー結果](./20261204T155353Z-review-scope-map-description-compatibility-slot-1-attempt-02.md)
- Jevは受理差を修正対象と評価した。Coordinatorは差分と拒否試験から修正を確認した。

## Follow-up

- RunnerとControl PlaneのCargo.lockはProtocol `37b6880` を参照している。今回の変更を含む版への固定先更新と配布版での検証が残る。
