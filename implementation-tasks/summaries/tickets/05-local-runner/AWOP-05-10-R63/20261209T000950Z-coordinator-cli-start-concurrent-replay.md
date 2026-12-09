# AWOP-05-10-R63 同時CLI起票の再送を復旧

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-09T00:09:50Z

## 実行結果

旧CLI受付試験をRustへ移す途中で、同じキーによる同時起票の一方が409になることを専用DBで確認した。起票を既存の承認処理と同じ直列化競合の再試行に接続し、毎回認可と受付状態を確認する。逆の承認判断は保存前に拒否されるため、検査は拒否と保存内容を比較する。統合候補は `f1945c3b2e8b998df6da362c793150422f4a7274`。

## 変更Path

- `crates/awop-control-plane/src/runner_conversation_context.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- 既存のPostgreSQLに81件の移行を適用。`cli_conversation_reads_the_saved_result_without_duplicate_writes` と `session_http_matches_cookie_csrf_and_persisted_transition` が成功。並行起票でRequest・会話・Commandを各1件増やし、同じRequest IDとCommandを返した。並行承認では承認とコマンドは各1件、逆判断の拒否後は承認版と件数が変わらなかった。
- 専用DB2個と試験用のDBユーザーを終了時に削除した。`cargo fmt --all -- --check` と `git diff --cached --check f9c1ecf` が成功。統合候補パッチのSHA-256は `ff079a259f5be7e07e9815772bc82830d502e2a845b7f037f0e9c5c4f7d50348`。

## Findings

- 旧試験にはトランザクション直前の権限失効や保存失敗を含む条件が残るため、旧試験ファイルと手動CIは維持した。候補のGitHub ActionsとStaging配布は未実行。[Workerの移行記録](./20261208T183413Z-slot-1-attempt-01.md)

## Follow-up

- 未照合のCLI受付条件を検証し、手動CIの他の受付試験と一緒に旧実装を撤去する。
