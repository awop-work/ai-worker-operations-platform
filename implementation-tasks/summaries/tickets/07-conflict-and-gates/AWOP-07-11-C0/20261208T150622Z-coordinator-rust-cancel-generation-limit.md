# 取消し受付と停止処理で復元世代の上限を共有

- Task: AWOP-07-11-C0
- Worker: coordinator
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v21`
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T15:06:22Z

## 実行結果

取消し受付とSTOP命令を作るSafety処理が、既存の復元世代の上限を共用するようにした。データベースに保存できても通信で扱えない世代は、TaskやClaimを更新する前に拒否する。

## 変更Path

- `crates/awop-control-plane/src/restore.rs`
- `crates/awop-control-plane/src/cancel_repository.rs`
- `crates/awop-control-plane/src/cancel_safety_outbox.rs`
- `crates/awop-control-plane/src/cancel_repository_test.rs`

## 検証

- 専用PostgreSQLで復元世代の上限を超える合成データに対し、取消し受付を拒否し、Task、Execution、Claim、Lease、命令、履歴、監査が変わらないことを確認した。対象1件が成功。失敗・スキップ0件。
- 同じ実行で、正しい世代のSTOP命令の生成と、対象を一意に特定できない場合の無変更拒否も通過した。Rustのフォーマット、コンパイル、Clippy、候補パッチ適用検査が成功。

## Findings

- v20の独立レビューで、受付と既存Safety consumerが異なる上限を使うことを確認した。Jevは `REQUIRED_FIX` を返したが確信度は基準未満で、確認候補も基準未満だった。Coordinatorは実際のDB制約と両方のRust処理から修正を決め、修正後の試験で拒否時の状態を照合した。 [独立レビュー](../../../2026-12/08/20261208T125608Z-review-g2-cancel-stop-target-bound-v20-slot-2-attempt-01.md)

## Follow-up

- 今回確認した範囲は受付からSTOP命令の保存まで。オフライン時の配送制限と再接続は既存の試験記録を参照し、旧取消し試験2件は統合CIに残す。
