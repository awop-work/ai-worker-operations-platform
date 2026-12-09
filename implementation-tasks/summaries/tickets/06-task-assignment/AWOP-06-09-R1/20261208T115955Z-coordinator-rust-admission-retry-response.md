# AWOP-06-09-R1 受付上限と再試行時刻

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v18`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T11:59:55Z

## 実行結果

Web割当APIが、サービス全体の受付上限に達したときの拒否で、判定が返した再試行時刻を `retryAt` として返すことを確認した。Webは旧版も現在のRustもこの時刻を返す。Runner CLIは旧版・Rust版とも、この上限の応答は `QUEUE_FULL` を返す。

## 変更Path

- `crates/awop-control-plane/src/browser_assignment.rs` の応答試験

## 検証

- `capacity_rejection_returns_the_retry_instant_to_the_browser` は1件成功、失敗0件。既存の受付上限と拒否時の書き込み不変を確認した実DB試験を再利用した。 [同時受領の検証](20261207T033404Z-coordinator-rust-concurrent-receipt-ci.md)
- 基準tree `ce546746` へのパッチ適用検査が成功。

## Findings

- 上限到達時の公開応答と、Project間の公平な候補選択は別の要件。今回の試験で公平な候補選択の製品経路までは確認していない。 [旧ゲートの比較記録](../../../2026-12/08/20261208T115333Z-review-g2-waiting-and-fair-admission-v17-slot-1-attempt-01.md)

## Follow-up

- Project間の公平選択と、失敗した配送後に待ち行列を復旧する経路の証拠を照合する。
