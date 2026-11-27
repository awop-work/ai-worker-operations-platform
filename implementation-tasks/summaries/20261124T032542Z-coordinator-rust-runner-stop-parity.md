# Runner R3 の実行所有と停止の比較

- Worker: Coordinator
- Attempt: ローカル独立検証
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-24T03:25:42Z

## 実行結果

Runner 84ab9b88 と Rust 1.99.1 を基準に、実行所有、停止処理、資源プローブ、VM Host の出力分離を確認し、各 Worker 報告を受け入れた。

## 変更Path

- 独立検証用の合成 Rust fixture は共通基盤の作業領域に保存した。Runner の製品ファイルは変更していない。

## 検証

- 認証済み同一操作は実行を共有する。処理が失敗または破棄されても生きている子の所有を保持し、停止側が持つロックを待たず、終了確認後に次を許可する。[実行所有](20261124T030528Z-rust-r3-runner-execution-lifecycle-slot-1-attempt-04.md)
- 旧版38件と Rust 比較が通過した。チェックポイント準備中の Cancel が先着できること、30秒の期限、時計が失敗した場合の猶予、観測不能の理由を既存の結果形式で送れることを確認した。[停止](20261124T032215Z-rust-r3-runner-execution-stop-slot-1-attempt-03.md)
- 旧版35件と Rust 比較が通過した。CPU・メモリ検査の期限超過は後始末に失敗しても同じ理由を保持し、合成資源証拠で実 Task を許可しない。[資源プローブ](20261124T030724Z-rust-r3-runner-resource-probe-slot-2-attempt-03.md)
- 旧版21件と Rust 比較が通過した。Host の3本の出力、不要な descriptor の分離、起動失敗と回収を照合した。列挙失敗の fork 後分岐で heap allocation が発生しないことも確認した。[Host プロセス](20261124T031327Z-rust-r3-runner-host-process-pipes-slot-1-attempt-03.md)
- 合流前の Rust 全体を固定依存でオフラインビルドし、書式を確認した。旧 installed service と Heartbeat の比較用テストは15件通過した。実 Host のプロセスツリー証拠を必要とする旧テスト2件は、この環境でスキップされた。

## Findings

- Native Host の通常終了、Cancel、不正イベント・結果、置換された制御ディレクトリの保持、期限後の子と出力の終了確認は通過した。強制停止の待ち時間をグループ終了と出力終了で共有する修正が残る。[Native Host](20261124T032355Z-rust-r3-runner-vm-native-host-slot-1-attempt-03.md)
- 実 VM、配布済み Runner と実利用データは検証対象外とした。R3 の完了は VM 境界と Runtime の合流を確認してから判定する。
