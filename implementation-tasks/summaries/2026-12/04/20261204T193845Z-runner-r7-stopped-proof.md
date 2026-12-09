# 初期解析中断後の停止確認

- Worker: Coordinator
- Attempt: 手動照合・検証
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-04T19:38:45Z

## 実行結果

読み取り専用レビューを受け入れた。通常起動の初期解析で操作が `STARTED` のまま中断した場合、Runnerを起動し直した後に、以前の所有プロセスの停止を証明する手段を寄せて記録する必要がある。保存結果が既にある場合の再送と、中断して結果がない場合を分けて確認した。[読み取り専用レビュー](./20261204T171530Z-review-r7-initial-analysis-stop-proof-slot-1-attempt-01.md)

## 変更Path

- 製品コードの変更なし。

## 検証

- Runner `1699715` の現行作業ツリーで、`analysis/transport.rs`、`runtime/initial_analysis.rs`、`runtime/initial_analysis_mailbox.rs`、`process/supervisor.rs`、`state/journal.rs` を照合した。
- `runner_initial_analysis_messages.rs` でControl Planeが `SAFE_STOPPED` を受けると、現在のBindingの停止処理に進むことを確認した。送信結果を確認する試験は今回実施していない。

## Findings

- Jevは指摘1・3・4を `REQUIRED_FIX`、指摘2と5〜10を `UNRESOLVED` とした。Coordinatorは通常Mailboxに停止確認がないことと、停止を不明のまま記録・送信するとサーバー側の状態に影響することから、修正が必要と判断した。
- 指摘2は配送待ち期限と解析を終了できる証拠の区別、指摘5はキャンセルと子生成が競合したときの扱い、指摘6は操作・世代・ダイジェストの照合を継続する条件。所有者を確認できる既存の停止経路を検証する必要がある。
- 指摘7〜10は、同じRunnerプロセスで確認した停止と、起動し直した後も確認できる停止を区別する。PIDだけを使うと再利用を識別できず、通常起動で完全な子孫観測を提供できるかも未確認。Jevの実装・要件確認の提案は、指摘5以外は閾値未満だった。

## Follow-up

- 停止を証明できる範囲を決め、子生成と中断が競合しても停止を誤記録しないことを検証する。再起動後に証拠がない操作の停止判断は保留とする。
