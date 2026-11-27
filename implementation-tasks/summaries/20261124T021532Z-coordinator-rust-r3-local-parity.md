# Runner R3 の局所検証

- Worker: Coordinator
- Attempt: ローカル独立検証
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-24T02:15:32Z

## 実行結果

R3 のアドレス分類、VM Host の結果・停止証拠、macOS のプロセス監督を受け入れた。Runner の基準版は `84ab9b88`、Protocol は `a716dbb4`、検証には Rust 1.99.1 を使用した。

## 変更Path

- 独立検証による製品変更なし。比較用 fixture は共通基盤の作業領域に保存した。

## 検証

- IPv4／IPv6 の分類、DNS レコードの順序と重複除去、予約アドレスの拒否を確認した。[Worker 報告](20261124T015557Z-rust-r3-runner-egress-address-slot-3-attempt-01.md)
- VM Host の終了結果18ケースと対象・フィールド不一致8ケースに加え、停止証拠と Host 資源保持を照合した。[Worker 報告](20261124T020538Z-rust-r3-runner-vm-result-slot-1-attempt-02.md)
- 専有グループの子が停止猶予の後に自力で終了する場合も、既存の順で最終観測を行い `SAFE_STOP` を返すことを macOS の合成プロセスで確認した。[Worker 報告](20261124T020843Z-rust-r3-runner-process-supervisor-slot-3-attempt-04.md)
- 旧版の Task Transport 54件、Path・環境・資源判定15件、R4 の Worktree・Finalizer・Cancel・再接続121件の既存テストが通過した。現行 Rust の Path・環境・資源判定は、同じ合成入力で独立比較を通過した。

## Findings

- 既存の通常 Task は、Transport が検証した入力から旧 Journal の結果を再送できる。Workflow 付きの操作では、旧版が正規化するフィールド順を使わない候補で `OPERATION_JOURNAL_PAYLOAD_MISMATCH` を再現した。受入は修正後の比較を待つ。
- HTTP Claim、結果送信、既存の VM Host と実行枠の接続は R3 の合流で検証する。
