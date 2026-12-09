# AWOP-10-02-C1 Rust版Staging配布の失敗時の記録を確認

- Worker: coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-05T03:41:42Z

## 実行結果

Workerが、既存のRust版Staging配布試験に旧サービスの停止失敗と移行後の検証失敗を追加した。Coordinatorが修正後の作業ツリーで同じ試験を再実行した。

## 変更Path

- `scripts/deployment/clean-deploy.test.ts`

## 検証

- `tsc -p tsconfig.deployment-tests.json` と `git diff --check` が成功。
- 対象の `Rust Control Plane reruns the migration plan and promotes the checked Staging bytes` が1件成功。失敗ケースと、続く正常配布・本番向けの梱包の両方を同じ試験で実行した。
- 旧Serviceの停止失敗時は、移行、切替、再起動、成功記録が発生しない。移行後の検証失敗時は、サービスを停止し、適用状況を不明として残し、成功記録は作らない。

## Findings

- 初回試験は、失敗ケースが共有するFixtureの切替状態を後続ケースが引き継いで失敗した。Workerが順序と旧Releaseの指定を修正し、Coordinatorが最終差分を検証した。
- Coordinatorの作業契約に含めた実行回数の制限で修正後の試験が未実行だったため、その制限を外して必要な再試験を行った。

## Follow-up

- この検証は合成の配布物と模擬サービスを使用した。実DBと配布先の受入は引き続き未確認。
