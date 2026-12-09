# AWOP-04-13-C1 実行Summary

- Task: AWOP-04-13-C1
- Worker: coordinator
- Attempt: manual-legacy-replan-input-20261204T022022Z
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-04T02:20:22Z

## 実行結果

既存のSupervisor再計画結果で旧版の `reasonCode` を受理し、`reason` に揃える。初回受理・保存と再送の照合に同じ変換を適用する。両項目の併記、空値、未定義の項目、発行済み命令と一致しない計画IDは拒否する。

## 変更Path

- `crates/awop-control-plane/src/runner_workflow_replan.rs`
- `crates/awop-control-plane/src/runner_workflow_explore_continuation.rs`
- `crates/awop-control-plane/src/runner_task_workflow_replay.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- Control Plane `26d9455` とProtocol `11c5bc6` の実コードで、HTTPから呼ばれるステージ検証を実行した。旧版は `reason` と `reasonCode` を同じ結果に変換し、両方がある場合、計画IDが省略された場合、別の計画IDの場合は拒否した。永続化を呼び出す前の検証で確認した。
- `cargo test --locked --offline -j 2 -p awop-control-plane --lib` のビルド出力でライブラリ試験を実行。159件成功、失敗0、既定のignore 26件。このうち `runner_session::task_liveness::replay` は15件成功、既定のignore 2件。新しい単体試験と既存の再送照合・影響レビュー試験を含む。
- 既存の隔離PostgreSQLでMigrationを80件適用・照合。`cargo test --locked --offline -j 2 -p awop-control-plane --test browser_auth_http session_http_matches_cookie_csrf_and_persisted_transition -- --ignored --quiet` が1件成功。別名による初回送信と正規名での同一再送は204、計画ID省略・併記・再送時の理由変更は409を返した。正規名で結果を保存し、Human Gateは1件、TaskはWAITINGとなった。終了後に試験専用DBを削除した。
- 対象4ファイルの `git diff --check` が成功。

## Findings

- 計画IDの省略は旧版の汎用Proposalパーサーを通るが、通常の結果受理では命令の `trace.taskPlanId` との照合で永続化前に拒否する。Rustも同じ条件で拒否する。
- 旧版コードの根拠は `src/control-server/runner-transport/task-transport.ts:2808`、`src/control-server/workflow/task-workflow-production.ts:152` と `:249`。Rustの起点は `3dc0c73` のローカル作業ツリー。
- 旧版は永続化前のステージ検証を実行した。Rustは認証済みHTTPから永続化まで確認した。配布版は未検証。

## Follow-up

- G2で配布版のWorkflow結果配送を確認する。
