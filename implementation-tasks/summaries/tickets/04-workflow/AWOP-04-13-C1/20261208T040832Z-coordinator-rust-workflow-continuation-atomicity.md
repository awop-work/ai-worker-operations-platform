# AWOP-04-13-C1 Implementation結果とValidationの実DB検証

- Worker: Coordinator
- Attempt: 旧結果継続ゲートの3ケースを既存Rust実DB試験へ統合
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-08T04:08:32Z

## 実行結果

既存の認証付きRust HTTP試験に、旧結果継続ゲートの3ケースに対応する検査を追加した。前回確認したEvaluator失敗時の検査と同じ差分にまとめ、Control Planeの登録作業ツリーへ適用した。

| 旧試験のケース | 今回確認した状態 |
| --- | --- |
| 1 Implementation結果と独立Validation | 同時に届いた同一結果と後からの再送でResult・Validation命令が各1件。別Result IDは拒否。Validationに同じ内容識別子を渡し、Snapshotは増えず、TaskはIN_PROGRESSのまま。 |
| 2 保存済みImplementationのExecution不一致 | 保存済みResultとEvidenceのExecution IDを別の合成値へ揃えた状態で、後続Validationを拒否。Result、Evidence、Outbox、Task、Executionの状態が変わらず、元に戻すと同じValidationを受理した。 |
| 9 契約変更・内容識別子欠落・後続命令保存失敗 | 契約番号違いと内容識別子欠落を拒否し、状態は不変。専用DBの制約でValidation命令の保存を失敗させると、先に保存したResultとEvidenceも巻き戻った。制約を外すと受理した。 |

## 変更Path

- Control Planeの `crates/awop-control-plane/tests/browser_auth_http.rs`
- specの `docs/migrations/rust/feature-inventory.md`

## 検証

- 変更後の `90c0bd4` 固定コピーと、既存差分に適用した登録作業ツリーをそれぞれ `cargo +stable test --no-run --test browser_auth_http --locked --offline` でコンパイルした。
- 両方で81件の移行を適用した専用PostgreSQLを使い、認証付き `session_http_matches_cookie_csrf_and_persisted_transition` は各1件成功。失敗・無視は各0件。実行後は作業用DBとロールを片付けた。
- 既存差分への適用、適用後の逆方向確認、対象ファイルの `rustfmt --edition 2024 --check` と `git diff --check` が成功。統合後の試験ファイルのSHA-256は `c5484d0b0a6cae0e74ad0cada329c6c7474f71256d2b88f5c48e0b30a5993d77`。

## Findings

- 診断名の差は移植条件に含めず、拒否と永続状態を検査した。旧ケース1のWorker配布物でのWorktree識別はこの追加試験の対象外で、既存のWorktree試験を参照する。[試験専用Transportの照合](../../../2026-12/08/20261208T033257Z-coordinator-g1-transport-evidence.md)
- Scope停止は、本体のWAITING・Gate・Checkpoint発行と、受理時の保存が固定Rustソースでつながっている。既存のCheckpoint実DB試験は後半に再利用できる。旧試験の契約内と契約外、直接とSafety Queueの4分岐をつないだ実測は残る。[Scope停止の照合](../../../2026-12/08/20261208T040350Z-review-g2-rust-workflow-scope-stop-boundaries-slot-1-attempt-01.md)

## Follow-up

- 残るWorkflow回帰と統合版の必須CIを確認する。旧結果継続ゲートは維持する。
