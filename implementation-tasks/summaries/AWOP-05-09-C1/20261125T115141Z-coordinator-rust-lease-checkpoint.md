# AWOP-05-09-C1 Rust Runner の Lease 喪失と Checkpoint 保存

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-25T11:51:41Z

## 実行結果

認証済みの Lease 喪失を受けると新規受付を閉じる。承認済みの Task Contract、所有 Worktree の Git 観測、Journal が一致する場合に Checkpoint v2 を保存する。保存できない場合は猶予を設けず停止処理へ進む。監督処理が停止と資源解放を確認した場合だけ、Checkpoint の checksum と旧実行の識別子に結び付いた停止証跡を保存する。

## 変更Path

- `crates/awop-runner/src/runtime/{execution,lease_stop,lease_checkpoint,worktree_host}.rs`
- `crates/awop-runner/src/state/mod.rs`
- `crates/awop-runner/src/repository/{worktree,system_worktree}.rs`

## 検証

Rust ワークスペースのオフラインテスト 280 件が成功。所有 Worktree を一時 Git リポジトリで復元して照合し、旧 Session、停止未確認、ファイル差し替えを拒否した。macOS の試験用 VM 起動経路の範囲照合も成功した。

## Findings

固定 Protocol は `529b0604741e1a0a2aecc2216fad9d601eb772d6`。先行 dispatch の部分成果を引き継ぎ、Checkpoint の保存と停止証跡の接続を Coordinator が完了した。

## Follow-up

実 Control Plane との切断・再接続の統合検証は今回の作業範囲外。
