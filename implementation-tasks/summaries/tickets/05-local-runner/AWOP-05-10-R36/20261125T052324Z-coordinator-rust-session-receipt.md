# AWOP-05-10-R36 Rust Runner のセッションと受け入れ判定

- Worker: Coordinator
- Attempt: 受け入れ判定の組み込み
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-25T05:23:24Z

## 実行結果

Task の受け入れ判定を現在の Runner Session に結び付けた。登録、資格情報、ローカルの同意と Git の状態を照合し、サーバーから `AVAILABLE / ENABLED / READY` を確認してから新規 Task を取得する。Worktree 準備前と実行直前にもローカルの許可を再確認する。Git の照合はブロッキング処理用のスレッドで実行する。

## 変更Path

- `crates/awop-runner/src/availability.rs`、`availability/installed.rs`
- `crates/awop-runner/src/runtime.rs`、`runtime/commands.rs`

## 検証

- 固定 Protocol で受付と Task 経路の合成テストが通過。受付が閉じた状態で claim しないこと、Worktree 準備中に停止を処理できること、準備後に受付が無効になると処理を開始しないことを確認した。
- Lease 照会を重ねた隔離候補では `startup_lane` が4件通過。実行直前の Lease 失効とローカル判定失効のどちらでも実行しないことを個別に確認した。
- 固定依存の Runner ライブラリテスト222件、統合テスト2件が通過。親テストから呼ぶ子プロセス用エントリ2件は単独収集から除外される。Rust の整形および差分確認が通過。

## Findings

- 既存のインストール済み起動は実行ホストを渡していない。この変更は、ホストを持つセッションの受け入れ経路に適用される。
- Lease 照会を試した候補ではローカルの契約候補を使用した。配布用の固定 Protocol は従来のリビジョンを指している。

## Follow-up

- R3 の試験用 VM ホストを接続した後、R4 の復旧とともに実際の起動経路を検証する。更新版 Protocol の固定リビジョンが揃い次第、Control Plane との互換性を確認する。
