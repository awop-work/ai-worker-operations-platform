# AWOP-05-11-C6-R12 Rust Runner の試験用 VM 起動候補

- Worker: Coordinator
- Attempt: 試験用起動の接続
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-25T05:46:56Z

## 実行結果

隔離候補のインストール済み起動に、明示的な試験用 VM ホストを接続した。既存の固定 Repository Command、現在の登録とセッション、ローカルの同意、資源プローブ、Task と Execution に一致した Lease が揃った場合だけ、Runner 管理下の Worktree を準備する。起動直前に同じ認可を再確認し、起動後は元の所有者に付随する VM を監視する。確認済みの停止結果は同じ VM 所有者へ返す。

## 変更Path

- `crates/awop-runner/src/runtime.rs`、`runtime/installed_vm_task.rs`、`runtime/commands.rs`、`runtime/execution.rs`、`runtime/worktree_host.rs`
- `crates/awop-runner/src/execution/vm_fixture.rs`、`execution/stop.rs`、`security/vm_boundary.rs`
- `crates/awop-runner/src/repository/worktree.rs`、`repository/system_worktree.rs`
- `crates/awop-runner/src/transport/` の Lease 照会

## 検証

- 隔離候補で Rust の整形確認、ライブラリテスト229件、統合テスト2件が通過した。候補はローカルの Protocol を参照するため、固定リビジョンの一致検査1件を除外した。親テストから呼び出す子プロセス用エントリ2件と、下記の実測テストは通常の収集から除外される。
- macOS の実測テストは別に1件通過した。固定 CPU、メモリ、実行時間のプローブを実行し、明示的な起動設定から試験用ホストが選択されることを確認した。同意がない場合、別コマンド、別 Execution、セッション交代後の Worktree 作成を拒否する。実ゲストは起動していない。
- `runner-lease-installed-vm-candidate-20261125.patch` が現在の Runner ソースに適用できることと空白エラーがないことを確認した。SHA-256 は `48886a94053a21a396afa0afac626134fb66e51b9cc1f2a39c99a275340b600a`。

## Findings

- Worker の2回の試行から接続差分は提出されなかった。Coordinator は旧実装の `state/task-worktrees` と読み取り専用の同意確認を根拠に、隔離候補を実装して検証した。
- 現在の登録に復旧が必要な Checkpoint または Journal がある場合、試験用ホストの新規起動を許可しない。R4 の復旧実装の完了判定は別途必要。
- パッチはローカルの契約候補に依存する。Runner リポジトリの固定契約は `a716dbb` で、今回の候補を組み込んだ配布物は作成していない。

## Follow-up

- 更新版 Protocol の固定リビジョンで Runner をビルドし、実ゲストの起動、Heartbeat、停止と資源解放、認証済み Result の受理を検証する。R4 の新規 Remote Cancel、Finalizer、復旧と、R5／R6 の通常起動経路を確認してから Control Plane 統合と配布受入を行う。
