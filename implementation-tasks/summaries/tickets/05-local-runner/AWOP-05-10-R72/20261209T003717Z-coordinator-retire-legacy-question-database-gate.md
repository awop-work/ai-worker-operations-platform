# AWOP-05-10-R72 旧質問DB試験の撤去

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-09T00:37:17Z

## 実行結果

旧質問DB試験の条件を、既存のRust会話HTTP試験に統合した。未回答が0件の初期状態、DBに保存した2問の順序・ID・公開項目、繰り返しGETでのDB不変、質問を順に回答して消えること、会話の順序とTask件数の保持を確認した。他Project・別Requester・退会・取消セッション・期限切れセッション・旧復元世代の6条件では、質問IDと本文が返らず、DBの質問行は変化しなかった。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`
- `tests/integration/awop-05-10-r72/` の `question-read.test.ts`、`database.ts`、`tsconfig.json`
- `.github/workflows/ci.yml`、`tests/fixtures/pr-integration-database.ts`、`tests/unit/run-compiled-tests.test.ts`、`tsconfig.control-plane-tests.json`

## 検証

- 既存PostgreSQL内の専用DBに81件の移行とCIの合成fixtureを適用した。`web_conversation_preserves_one_operation_through_runner_reconnect` 1件が成功した。初回は、期限切れを検知した製品が `EXPIRED` を保存し、試験データの復元で状態が残った。次の条件に備えて試験データの状態も戻す修正を行った。専用DBと一時ユーザーは削除済み。
- 残る手動受付ジョブの登録を検査する `run-compiled-tests` の対象1件、`tsc --showConfig`、Rust整形と `git diff --cached --check` が成功。統合候補treeは `501326dde11677937d10ec5835f4c4dbc8a15557`、候補パッチのSHA-256は `c935bccdfa9e0f270689a60ba94e67c8a0ac67d3f05acdf0e3a50afe61a496b6`。

## Findings

- 旧Unit試験が参照する応答fixtureと、他の旧手動受付試験は残る。この候補でのGitHub ActionsとStaging反映は未実施。

## Follow-up

- 残る会話受付・初期解析の旧手動試験を既存のRust検証へ移した単位で撤去する。
