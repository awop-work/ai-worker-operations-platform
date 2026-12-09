# 取消しの認可競合と監査書込みの再試行を検証

- Task: AWOP-07-11-C0
- Worker: coordinator
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v23`
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T15:38:13Z

## 実行結果

既存Rust取消し試験に、Projectのロック待ちの間に所属を失効させる競合、監査の永続的・一時的な失敗、完了済みTaskの取消し拒否を追加した。

## 変更Path

- `crates/awop-control-plane/src/cancel_repository_test.rs`

## 検証

- 隔離PostgreSQLで `cancellation_admission_is_atomic_and_preserves_pending_safety` が成功1件、失敗・スキップ0件。一意性エラーでは1回で中止し、継続する直列化競合では3回で中止した。一時的な競合は次の試行で成功し、失敗した試行の変更は残らなかった。所属失効と完了済みTaskの拒否では、状態・Queue・履歴・監査を維持した。
- v22で当該試験を実行し、v23で取消し試験の差分を保持した。RustのテストビルドとClippyが成功。

## Findings

- C0とC2の旧試験全体の置き換えには、Claim済みTaskの同時取消しの監査内容と、旧Executionを使う操作拒否の検証が残る。 [独立レビュー](../../../2026-12/08/20261208T153127Z-review-g2-cancel-final-gate-v22-slot-1-attempt-01.md)

## Follow-up

- 旧取消し試験2件を維持し、残る条件だけを同じ隔離DBにまとめる。
