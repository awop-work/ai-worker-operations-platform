# audit-runner-workflow-result-binding-dec03 実行Summary

- Task: audit-runner-workflow-result-binding-dec03
- Worker: slot-3
- Attempt: 8c657d01-df96-48a3-9b5b-9a36438e70b7
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T16:15:37.350Z

## 実行結果

旧Runnerの通知元・結果と命令の結合、およびRustの対応する識別子照合と再開処理を確認した。Rustの通常呼出元については、指定された読取範囲内の一次ソースだけでは全体を確認できなかった。

## 変更Path

- なし

## 検証

- git grep -n -E 'execute_agent_in_worktree|execute_validation_in_worktree|workflow::dispatch|dispatch::execute' f25d5bc -- crates/awop-runner/src/workflow: 配布版の指定ディレクトリ内では execute_agent_in_worktree の定義と試験内の4呼出しを確認。リポジトリ全体の通常呼出元の有無はこの検索では確定できない。
- git grep -n -E 'execute_agent_in_worktree|execute_validation_in_worktree|workflow::dispatch|dispatch::execute' HEAD -- crates/awop-runner/src/workflow: 現HEADの指定ディレクトリ内でも同じ定義と試験内4呼出しを確認。テストは実行していない。

## Findings

- 報告（未検証）: 観測事実: 旧実装の src/runtime/task-workflow-results.ts:189–234 は、認証済み命令の受付オブジェクトをキーに WeakMap で stage、完全な trace、ownerUserId、kind を保持する。JSONコピーや型キャストした別オブジェクトは同じ受付として扱われない。VALIDATION は REPOSITORY_COMMAND、その他は AI_CLI に限定する。
- 報告（未検証）: 観測事実: 同ファイル:236–279 は通知元を claim の projectId、taskId、executionId、runnerId、sessionId、所有ユーザー、および現在 session の runnerId、sessionId、restoreGeneration に照合し、repositoryId が指定された場合はそれも照合する。結果オブジェクトと認証済み受付の対応も WeakMap で保持するため、この対応自体はプロセス内のオブジェクト同一性に依存する。
- 報告（未検証）: 観測事実: Rustの crates/awop-runner/src/workflow/result.rs:43–104 は命令と結果の stage、trace 全体、および出力内に存在する対応識別子を照合する。trace の例には projectId、repositoryId、taskId、taskPlanId、executionId、contractVersionId、contractVersionNumber、contractContentDigest、runnerId、runnerSessionId、restoreGeneration、commandId、operationId がある。VALIDATION／EVALUATION の resultId は operationId のSHA-256から導出し、VALIDATIONの再送別名も存在すれば同じ値を要求する。この照合単体は結果の認可や証拠の正当性を確立しない。
- 報告（未検証）: 観測事実: crates/awop-runner/src/workflow/channel.rs:150–176,305–326 は命令ごとの nonce と命令を要求に記録し、結果の nonce と命令への識別子一致を照合する。同ファイル:421–452 の試験コードは異なる nonce、古い executionId、および正しい結果を扱う。dispatch.rs:295–333 は実行前後に現在の所有権を確認し、識別子・秘匿情報・証拠を検査して結果を返す。
- 報告（未検証）: 観測事実: crates/awop-runner/src/workflow/resume.rs:58–83,125–182 は保存済み runner／session／restoreGeneration、旧 executionId、送信済み判断通知、旧実行の停止、新しい claim の有効性を確認してから新 executionId に切り替える。試験コード:230–295 は古い世代、停止未確認、lease喪失を拒否し、通知を保持したまま重複再開を扱う。この処理は判断待ちからの再開であり、Workflow結果の通常配送を検証するものではない。
- 報告（未検証）: 記録との照合: docs/migrations/rust/2026-11-30-parity/runner-workflow-command-handover.md:3–14 は30条件の命令・結果ID引渡しの一致を記録する一方、その比較はAI CLI実行や結果配送を対象とせず、配布版の execute_agent_in_worktree の4呼出しは試験内と記載する。指定されたRustディレクトリの一次ソース検索はその4呼出しと整合するが、通常経路全体の不在を独立に証明しない。
- 報告（未検証）: 提案: 通常配送を判定するには、対象をRunnerの実行入口と結果送信・再接続の呼出元まで明示的に拡張し、配布版固定コミットの一次ソースを追跡する。未解決: 現在の読取範囲では、旧WeakMapの受付に相当する通知元の信頼がRustの通常入口でどのように確立され、再開後に結果配送へ引き継がれるかを確定できない。

## Follow-up

- Rustの通常入口、結果配送、再接続の呼出元を一次ソースで確認するため、runnerの該当 runtime・execution・transport 範囲への読取許可が必要。
