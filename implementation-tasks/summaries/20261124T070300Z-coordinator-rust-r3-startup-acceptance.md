# Runner Rust 移植 R3 起動の受入記録

- Task: rust-r3-runner-runtime-integration
- Worker: Coordinator
- Attempt: R3 の第8試行を確認
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-24T07:03:00Z

## 実行結果

起動済みの認証 Session に条件付きの Task／Cancel 受領を接続した。作業境界を発行するローカル authority が利用できる場合に、新規の受領と実行前の認可を確認する。R4 の Worktree 発行が未接続の通常起動では軽量通信を続ける。Coordinator は第8試行の報告、実ツリーの内容、受入条件を照合し、R3 のローカル統合を受け入れた。[実行記録](20261124T065904Z-rust-r3-runner-runtime-integration-slot-1-attempt-08.md)

## 変更Path

- Runner `crates/awop-runner/src/runtime.rs`
- Runner `crates/awop-runner/src/runtime/commands.rs`
- Runner `crates/awop-runner/src/runtime/execution.rs`
- Runner `crates/awop-runner/src/transport/message.rs`

## 検証

- `cargo +stable test --offline --locked -p awop-runner` の対象フィルターで runtime 19件、transport message 4件、process 4件、起動引数 1件が成功。隔離コピーと適用後の Runner で実行した。
- `cargo +stable fmt --all -- --check`、`git diff --check` と未追跡ファイルの空白検査が成功。
- 同じ起動関数を使う合成ケースで、受領権限がない状態、作業保留中の Heartbeat と Lease、重複 Task の後の Cancel、元所有者の停止、一度の実行と同一結果の再送、Session 交代を確認した。

## Findings

- 第7試行では共有起動関数と同じ fixture 内の Heartbeat 検証が不足していた。第8試行で両方を補い、以前からの差分を保持した。
- 合成の Worktree／資源 authority を使用した。実 Keychain、実 VM、利用者の作業ツリー、外部送信、署名・公証は未検証。

## Follow-up

- R4 で実 Worktree の発行と復旧時の受付を接続する。R5〜R7 の機能を統合した後、R8 で導入更新と配布を検証する。
