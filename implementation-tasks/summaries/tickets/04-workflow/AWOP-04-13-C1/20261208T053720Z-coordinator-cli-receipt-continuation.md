# AWOP-04-13-C1 通常CLI受領から子タスク作成までの回帰

- Worker: Coordinator
- Attempt: 手動記録／旧結果継続ゲートの第7ケース
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-08T05:37:20Z

## 実行結果

認証済みのCLI受領で作成されたSTARTから、ExploreとSupervisorの結果受付までを既存のRustルーターで確認した。CLI受領、配信データ、Explore命令のダイジェストは互いに異なり、保存結果は元の受領ダイジェストを参照した。受領時の命令と発行証跡は処理後も同じだった。

専用PostgreSQLで子タスクの挿入を失敗させると、結果、命令、証跡、状態・工程履歴、Provider実行の監査は変わらなかった。制約を解除して同じ結果を送ると、子タスクと監査が各1件保存され、同じ結果の再送でも増えなかった。

## 変更Path

- Control Planeの `crates/awop-control-plane/src/runner_task_receipt.rs` の試験
- Control Planeの `.github/workflows/ci.yml`
- specの `docs/migrations/rust/feature-inventory.md`

## 検証

- 81件の移行を適用した専用PostgreSQLで、現行作業ツリーの `cli_receipt_delivers_explore_and_preserves_result_provenance` が1件成功。失敗・無視0件。試験用DBとロールは片付けた。
- 現行作業ツリーで `cargo +stable test --no-run --lib --test browser_auth_http --locked --offline`、対象の `rustfmt --check`、`git diff --check` は成功した。CIのYAMLを読み取り、変更したDB試験ステップを `bash -n` で確認した。
- CIでは既存のRust実DBジョブの試験選択に追加し、対象試験1件の成功行を確認する。統合版のGitHub Actionsは未実行。

## Findings

- Workerは経路をつなぐ試験を追加した。報告の結果は専用DB未実行の `partial` で、Coordinatorは `changes_requested` として回収した。配信データは生のJSONからダイジェストを確認し、Supervisorの合成結果に既存契約が求めるProvider実行情報を補って、Coordinatorが実DBで検証した。[Workerの記録](./20261208T051550Z-slot-1-attempt-01.md)

## Follow-up

- 統合版の必須CIで対象試験が実行されることを確認する。旧結果継続ゲートの撤去は、全ケースの照合とG1受入の後に判断する。
