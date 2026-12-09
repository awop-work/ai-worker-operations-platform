# review-g2-ownership-demo-unmatched-conditions 実行Summary

- Task: review-g2-ownership-demo-unmatched-conditions
- Worker: slot-1
- Attempt: 02df4528-9b8f-4879-8338-72c8d86fbc2f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T12:43:49.746Z

## 実行結果

指定された未照合条件を静的に比較した。Branch probe、DEMO の credential 非開示、STANDARD 既定値には現行 Rust assertion がある。旧 Project 作成時の Repository 同時登録と Audit 失敗時 rollback は同じ境界で対応しない。stale generation の旧内部拒否監査は現行公開経路の試験と同等ではなく、保存時競合を含む要否は未確定。

## 変更Path

- なし

## 検証

- 旧 commit 26d9455、G2 候補、前回レビューおよび関連要件・Summary の読み取り: 静的照合のみ。指示に従いテスト再実行、ファイル変更、外部サービス接続は行っていない。候補全体の非 skip 成功は確認していない。

## Findings

- 報告（未検証）: 【事実・Project bootstrap】旧 tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:664 は Repository を含む Project 作成の初期行と REPOSITORY_REGISTERED 監査、監査失敗時の Project・Repository・監査などの rollback を検証する。現行 crates/awop-control-plane/src/browser_project_create.rs:109 は名前だけで Project を作り、同:159 の初期化には Repository 登録がない。現行 crates/awop-control-plane/src/browser_repository_ownership_test.rs:470 は既存 Project への別途登録で監査失敗時に 503 と登録・監査件数不変を確認するが、旧の Project 全体の原子性を検証しない。旧の Repository 同時 bootstrap が現行仕様でも必要か、要件の確認が残る。
- 報告（未検証）: 【事実・branch probe】現行 crates/awop-control-plane/src/browser_repository_ownership_test.rs:309 は branch 不在・アクセス不能を 422、provider 不可を 503 とし、同:348 で Repository と Audit がともにゼロと確認する。同:355 以降は成功 probe の登録 201 と所有権競合 409 を確認する。旧 tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:1252 の branch 検証後登録に対応する。
- 報告（未検証）: 【事実・stale generation】旧 ownership test:1036 は内部 Repository 操作に古い generation を直接渡し、登録・解除拒否、状態不変、各 Project の GENERATION_REJECTED 監査を要求する。現行 browser_repository_ownership_test.rs:234 は restore 後の旧 Browser Session による POST・DELETE が 403、Repository と Audit が不変であることを確認する。POST は probe 到達前に拒否され、旧の内部境界への直接入力とは異なる。requirements/10-deployment-and-quality.md:126 は古い世代の更新拒否を要求するが、この読取範囲では入口で拒否された要求に旧と同じ Repository 拒否監査を要求する根拠は確認できない。保存時の認証・世代失効競合については別途確認が必要であり、この試験だけで旧内部監査の同等性は主張できない。
- 報告（未検証）: 【事実・DEMO credential】旧 tests/integration/awop-11-02-c1/demo-initial-analysis-flow.ts:530-533 は公開 draft に Runner credential が含まれないことを確認する。現行 crates/awop-control-plane/tests/initial_analysis_demo_http.rs:53-75 は fixture の Runner credential material を生成し、同:222 で取得、同:443-455 で HTTP draft projection に material と Browser Session 値が含まれないと確認する。該当する追加 assertion は不要。
- 報告（未検証）: 【事実・STANDARD】現行 crates/awop-control-plane/tests/browser_auth_http.rs:5337-5354 は通常 Project の公開作成後、DB の project_kind が STANDARD、version が 0、automatic_commit・automatic_push・automatic_draft_pr がすべて false であると確認する。旧 demo-initial-analysis-flow.ts:312-315 の STANDARD 既定値に対応する。前回レビューが引用した synthetic 初期解析の既存成功記録は候補全体の実行結果を示さない。

## Follow-up

- 旧の Repository 付き Project 同時 bootstrap が現行要件で必要かを、対象の正式要件・決定に照らして判定する。必要なら Project・Repository・監査の一体 rollback を同じ公開境界で検証する。
- 保存処理中の generation 失効競合と拒否監査の要件を確認する。旧 Session が公開入口で拒否されるケースだけから、旧内部拒否監査の要否を断定しない。
