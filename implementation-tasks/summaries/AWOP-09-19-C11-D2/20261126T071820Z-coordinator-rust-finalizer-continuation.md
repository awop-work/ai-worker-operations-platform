# AWOP-09-19-C11-D2 Rust Finalizer の開始と継続

- Worker: coordinator
- Attempt: 隔離 PostgreSQL・HTTP 検証
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-26T07:18:20Z

## 実行結果

C6 の Runner からの明示開始を、受理済みの検証 Snapshot、現行 Lease、承認済み範囲、作業ツリーと照合する処理に接続した。指示は既存の共同キューへ登録する。C9 では保留の証跡を保存する前に中断された旧形式の成功結果を復元し、保存済みの操作 ID で次の段階へ進める。

## 変更Path

- `crates/awop-control-plane/src/runner_finalizer_automatic.rs`
- `crates/awop-control-plane/src/runner_task_liveness.rs`
- `crates/awop-control-plane/src/runner_task_workflow_replay.rs`
- `crates/awop-control-plane/src/runner_workflow_explore_continuation.rs`
- `crates/awop-control-plane/src/runner_workflow_verified_snapshot.rs`
- `crates/awop-control-plane/src/runner_workflow_finalizer_queue.rs`
- `crates/awop-control-plane/src/runner_workflow_finalizer_recovery.rs`
- `README.md`

## 検証

- 合成 PostgreSQL の Runner 認証付き HTTP 入口で Commit 指示を1件登録した。同一要求の再送で件数が変わらず、無効な認証と異なる作業ブランチを拒否した。
- 証跡のない旧形式の成功行から Push 指示が保存済み ID で1件だけ登録された。ダイジェスト不一致と古い Impact Snapshot を拒否した。
- 統合したローカルソースで fmt、Clippy、通常の Rust テスト124件が成功した。
- 隔離 DB に対象行を確定して接続を閉じた後、Finalizer Worker の起動を検証した。元の ID の Push 指示が1件保存され、Worker と DB 接続を再度作り直しても重複しなかった。

## Findings

明示開始と保存済み結果を起点とする継続の所定の経路を確認した。前回形式の全組合せと実 Git 操作を含む各段階の結合確認は未実施。
