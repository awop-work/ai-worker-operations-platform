# census-runner-command-errors 実行Summary

- Task: census-runner-command-errors
- Worker: slot-2
- Attempt: 1394c226-6496-4b82-91a0-d09942b8b412
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-30T10:41:23.561Z

## 実行結果

84ab9b8のTSとf25d5bcのRustのTask CLIを静的に比較した。公開CLIの省略指定は多くが共通だが、Rustはretry-cancel-cleanupを追加し、未知のtaskサブコマンドを終了コード1で扱う。TSの内部パーサーと公開CLIのデフォルト補完は区別して評価した。

## 変更Path

- なし

## 検証

- git showおよびgit grepによる指定コミットの静的比較: 対象ファイルと、公開CLIの引数補完・watch・finalizeパーサーを読み取り専用で確認。テストや実装は実行していない。

## Findings

- 報告（未検証）: 観測: listは両公開CLIで--project-idが必須、--operation-id、--runner-binding-id、--clientは省略可能。receive/resumeはさらに--task-idが必須で、resumeの--previous-execution-idも公開CLIでは省略可能。TSは補完後の内部パーサーでこれらを必須とする。TS: src/runtime/runner-task-read-defaults.ts:12、:20、:46、src/runtime/runner-task-command-defaults.ts:13、:80、src/runtime/cli.ts:526、:566。Rust: crates/awop-runner/src/runtime/task_cli.rs:47、:145。
- 報告（未検証）: 観測: 両者ともlist/receive/resumeのフラグを任意順の値付きペアとして受け、重複・未知フラグ・不正なclientを拒否する。clientはCODEXまたはCLAUDE_CODE。TSの内部パーサーの構文エラーはstderrと終了コード2、操作失敗は1、成功は0。Rustの該当構文エラーも2、操作失敗は1、成功は0。TS: src/runtime/cli.ts:472、:509、:798、:927。Rust: crates/awop-runner/src/runtime/task_cli.rs:47、:102、:235。
- 報告（未検証）: 観測: answerは両公開CLIで--project-idと--task-idの組、または--notification-idと--choiceによる指定を受け、--operation-idを省略すると生成する。対話回答はスコープとTTYを必要とする。TSの内部answerパーサーは--operation-id、--notification-id、--choiceを厳密に要求する。TS: src/runtime/runner-task-command-defaults.ts:15、:36、:98、src/runtime/runner-task-watch-cli.ts:13、:39、src/runtime/cli.ts:618。Rust: crates/awop-runner/src/runtime/task_decision_cli.rs:65、:341、crates/awop-runner/src/runtime/task_terminal.rs:124。
- 報告（未検証）: 観測: finalizeは両者ともJSONを位置引数または--command-jsonの値として受け、余分な引数を拒否する。構文・コマンド検証失敗は2。TS: src/runtime/cli.ts:593、:803。Rust: crates/awop-runner/src/runtime/installed_finalizer/manual.rs:24、crates/awop-runner/src/runtime/status.rs:66。
- 報告（未検証）: 観測: watchは両者とも--project-idと--task-idを各1回、どちらの順序でも受け、それ以外の組を拒否する。無効なwatch入力は対話入口で終了コード1となる。TS: src/runtime/runner-task-watch.ts:13、:16、src/runtime/runner-task-watch-cli.ts:31、:53。Rust: crates/awop-runner/src/runtime/task_decision_cli.rs:36、crates/awop-runner/src/runtime/task_terminal.rs:262、:316。
- 報告（未検証）: 差分: Rustはtask retry-cancel-cleanupを認識し、--project-idと--task-idを必須、--operation-id、--runner-binding-id、--clientを任意として受け付ける。TSの指定コミットのsrc/runtimeに同名コマンドはなく、内部taskパーサーはreceive/resume以外を拒否する。TS: src/runtime/cli.ts:526、:703。Rust: crates/awop-runner/src/main.rs:334、crates/awop-runner/src/runtime/task_cli.rs:47。
- 報告（未検証）: 差分: task単独または未知のサブコマンドは、TSの内部CLIでは入力不正として終了コード2になる。一方Rustのmainは既知サブコマンドの振り分け前に「Runner operation unavailable」をstderrへ出し、終了コード1で返す。TS: src/runtime/cli.ts:526、:703、:803。Rust: crates/awop-runner/src/main.rs:334、:348。
- 報告（未検証）: 未確認: finalizeのJSON内部の契約差とRustのvalid_cli_identifierの実装は、指定された比較対象外のcodec・transportに依存するため、同等性を断定していない。

## Follow-up

- なし
