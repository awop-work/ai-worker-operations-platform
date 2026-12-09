# AWOP-04-13-C1 Evaluator失敗時の永続状態

- Worker: Coordinator
- Attempt: Rust実DB試験の既存fixtureに失敗時の検証を追加
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-08T04:01:53Z

## 実行結果

`90c0bd4` の隔離コピーに検査を追加した。失敗分類がないEvaluator結果を認証済みHTTPで拒否し、Result、Evidence、後続命令、元命令の応答記録が変わらないことを確認した。同じ結果に分類を加えて送ると受理され、結果を1件保存して既存の再計画から判断待ちへ進んだ。新しいSnapshot、Finalizerの保留証拠、Finalizer命令は増えなかった。

## 変更Path

- Control Planeの候補は `crates/awop-control-plane/tests/browser_auth_http.rs` だけ。登録作業ツリーに適用していない。
- `spec` の `docs/migrations/rust/feature-inventory.md`

## 検証

- `cargo +stable test --no-run --test browser_auth_http --locked --offline` と対象ファイルの `rustfmt --edition 2024 --check` が成功した。
- 既存のローカルPostgreSQLに専用DBとロールを作成し、81件の移行を適用した。認証付きの `session_http_matches_cookie_csrf_and_persisted_transition` は成功1件、失敗と無視は0件。試験終了後にそのDBとロールを削除した。
- 初回は試験が受け付けるDB名の条件に合わず中断した。その初回分も片付け、専用DB名を修正して成功した。製品や既存DBの設定は変更していない。
- 候補のSHA-256は `0fa03a2acaf5f99cf1030be738dfb92edeb0e1bb360cb8ea895b7548486eb0a7`。既存差分を含む登録作業ツリーにも `git apply --check` が成功した。

## Findings

- 旧ゲートの「失敗分類欠落時に永続状態を変えない」保証を局所で確認した。診断名だけの違いは移植条件から外した。分類付き失敗からの再計画では、結果保存とFinalizerを発行しない保証を補った。 [旧11ケースと現行CIの照合](../../../2026-12/08/20261208T035010Z-review-g2-workflow-result-gate-current-slot-1-attempt-01.md)

## Follow-up

- 残る旧ケースのアサーションを同じfixtureでまとめて検証し、現行Rust必須CIへ反映するまで旧ゲートを維持する。
