# review-runner-remote-finalizer-dec03k 実行Summary

- Task: review-runner-remote-finalizer-dec03k
- Worker: slot-2
- Attempt: e89a125e-ac56-4f6b-930f-1de68ea955d1
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T00:10:11.146Z

## 実行結果

指定3ファイルの通常入口と主要な差を読み取り専用で照合した。既存の実測結果を再利用し、Remote Cancelの失敗後の再確認、Finalizerの結果判定、実プロセス設定の差を確認した。ただし全分岐と後始末の完全な照合には至っていない。

## 変更Path

- なし

## 検証

- 静的読取と既存 runner-finalizer-effects.tsv・runner-finalizer-results.md の確認: 実測を再利用。新たなテストやGit操作は実行していない。

## Findings

- 報告（未検証）: remote-cancel-finalizer.ts: performRevert（src/cancel/remote-cancel-finalizer.ts:460）は、gh pr revert が非ゼロなら後続の一覧取得を行わず FAILED を返す（同:480–486）。Rustの revert（crates/awop-runner/src/cancel/remote_git.rs:275）は失敗または応答喪失後も一覧を取得し、OPENなら待機、MERGEDなら統合確認、未確認ならUNKNOWNとする（同:334–346）。通常入口は旧 src/runtime/remote-cancel-loop.ts:303、Rust crates/awop-runner/src/runtime.rs:1168。closeとdeleteは両版とも変更呼出しの返答にかかわらず状態を再取得するが、削除時は旧版が無条件の --delete、Rustは期待OIDを指定したforce-with-leaseを使う（旧:493–529、Rust remote_git.rs:54–159）。旧の既定タイムアウトは30秒、出力上限は64 KiB、Rustも30秒だが512 KiB（旧 src/runtime/remote-cancel-production-host.ts:1968、src/cancel/remote-cancel-finalizer.ts:97、Rust installed_remote_cancel.rs:81–116）。
- 報告（未検証）: git-finalizer.ts: createRunnerFinalizerのコミット・push・ドラフトPR判定は旧の通常ホスト src/runtime/remote-cancel-production-host.ts:1368–1387 で使われる。既存比較900条件ではコミット494条件中20、PR250条件中8で返答差があり、push156条件では差がなかった。例えばPR作成成功後の一覧取得が認証失敗なら、旧版はUNKNOWNを保存し再試行で既存PRを確認できるが、Rustは認証失敗を確定して再試行時に再取得しない（旧 src/finalizer/git-finalizer.ts:1041–1077、Rust crates/awop-runner/src/finalizer/reconcile.rs:91、finalizer.rs:150）。これは操作判定の差であり、資料が別途記録するRust通常起動で新規Finalizer開始が失われる問題とは区別する。根拠は docs/migrations/rust/2026-11-30-parity/runner-finalizer-results.md:3–13。
- 報告（未検証）: process-ports.ts: createFinalizerProcessPorts（src/finalizer/process-ports.ts:406）は通常ホストから利用され、processRunnerとtimeoutの上書きは注入可能だが、通常設定はexecFile、各コマンド60秒、64 KiB（同:45–91、406–442）。Rustの配布Finalizerはclaim期限を処理全体に適用し、ネットワーク出力上限は512 KiB（crates/awop-runner/src/runtime/installed_finalizer/claimed.rs:179–207,334–371）。旧 commitは実indexにgit add後、失敗時にコミット検索を行う（旧 process-ports.ts:665–725）。Rustは隔離indexでstageし、検証後に実indexを公開してupdate-refする（crates/awop-runner/src/repository/system_worktree/finalizer.rs:235–257,303–355）。既存39条件ではPR一覧100件で旧版が一致を採用する一方、Rustは打切りの可能性をUNKNOWNとし、ls-remoteの余分な空行でも判定が異なる（runner-finalizer-results.md:15–20）。これらはアダプターの差であり、注入ポート単体の差を通常起動で失われた機能と断定しない。

## Follow-up

- Remote Cancelの保存済みUNKNOWN・再送・再受領の全分岐、およびプロセス停止失敗後の後続操作を、旧execute（src/cancel/remote-cancel-finalizer.ts:532）とRust handoff・配布ループで継続照合する。
- Finalizerの実index公開後の失敗・停止時の後始末、コマンド環境とエラー分類、テスト専用注入条件の到達性を全分岐で確認する。既存900条件は注入した応答の比較であり、実GitやGitHubとの動作検証ではない。
