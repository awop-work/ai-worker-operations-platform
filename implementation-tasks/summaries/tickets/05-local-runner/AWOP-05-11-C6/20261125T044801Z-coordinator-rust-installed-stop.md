# AWOP-05-11-C6 Rust 常駐サービスの終了

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `runner`
- Updated At: 2026-11-25T04:48:01Z

## 実行結果

通常の登録済み Rust 常駐サービスに SIGTERM を渡すと、通信の待機を中断して現在のセッションを無効化し、解析と会話のレーンの終了を待つ。子プロセスの解放が確認できない結果は正常終了と区別する。

## 変更Path

- `crates/awop-runner/src/runtime.rs`
- `crates/awop-runner/src/runtime/{shutdown,initial_analysis,installed_conversation}.rs`

## 検証

- 対象の Runtime テスト53件が成功した。接続待ちの中断、解析と会話の終了待ち、休止モードのソケット解放を含む。
- macOS 上で、合成登録とローカル TLS のみを使って通常の常駐サービスを起動した。TLS が応答しない状態で SIGTERM を送ると、120秒の HTTP タイムアウトを待たず4秒以内に正常終了した。ソケットを解放し、登録と Journal の内容は同一だった。

## Findings

- 同じテストバイナリでも、sandbox 内では Unix ソケット初期化に失敗した。制約のない試験環境の結果と区別する。Worker の報告は partial で、再試行の判定も保留になった。
- Runner の隔離コピーに Lease 照会の変更を適用し、ローカルの Protocol 候補で照会3件とコマンドレーン6件が成功した。固定 Protocol リビジョンを使った配布の検証と実 Control Plane との結合は残る。
- 通常停止、Journal、VM と Artifact の最新差分を重ねた隔離ビルドでは224件が成功した。残る1件は、ローカルパスで指定した Protocol 候補に固定 Git リビジョンがないことを検出した。子プロセス用の試験エントリ2件は親テストから呼ばれる。
- 現行の固定 Protocol 依存でビルドした Runner ライブラリは221件成功、失敗0件。子プロセス用の試験エントリ2件は親テストから呼ばれる。Rust の書式と変更ファイルの空白検査も通過した。

## Follow-up

- Task 実行ホストを接続し、Task や VM にリソースが保持されている状態の停止を検証する。
