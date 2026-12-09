# R1 復旧待ちの外部操作照合

- Worker: coordinator
- Attempt: 現行の読取と報告の認可確認
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T08:06:30Z

## 実行結果

現行の通常起動経路で、復旧待ちの間に結果不明のFinalizerを再照合できる入口は確認できなかった。レビューで参照が欠けていたControl PlaneのTask読取をCoordinatorが確認した。 [調査報告](20261205T080339Z-review-r1-current-recovery-authorization-slot-1-attempt-01.md)

## 検証

- Control Plane `runner_task_read.rs` の `d17418ec` は、現在の所有者、Session、Bindingを確認し、Task状態だけを返す。Git操作の結果は返さず、保存もしない。
- Runner `runtime.rs` の `862d1a0d` と `runtime/commands.rs` の `8ac5850f` では、稼働中の取消しを継続する。通常のホストは外部操作の見直しを行うメンテナンス処理を提供しない。通常と手動のFinalizerは、復旧待ちの解消を前提とする。
- 旧固定版 `84ab9b8` の通常の再接続構成にも、Git操作の観測器を渡した箇所は見つからなかった。正規の記録に対し、現行の入口で権限を維持して再照合し、待機を解除するところまでは未検証。

## Follow-up

既存の同一操作・同一所有者・復元世代の照合を延長できる証拠が得られた段階で、通常起動の受入条件を検証する。
