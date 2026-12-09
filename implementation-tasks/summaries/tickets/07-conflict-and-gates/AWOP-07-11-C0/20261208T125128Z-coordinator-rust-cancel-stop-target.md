# 取消し時の停止対象の照合

- Task: AWOP-07-11-C0
- Worker: coordinator
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v20`
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T12:51:28Z

## 実行結果

内部取消し受付がSTOP命令を必要とする場合、保存済みExecution、RunnerとSession、Claim・Lease、現行の復元世代、Taskの一意なRepository紐付けから停止対象を照合する。対象が不明な場合は取消しを受理せず、状態を保持する。Leaseを解放した停止済みWAITINGは、STOP命令を追加せず受理できる。

## 変更Path

- `crates/awop-control-plane/src/cancel_repository.rs`
- `crates/awop-control-plane/src/cancel_repository_test.rs`
- `.github/workflows/ci.yml` のRust専用DB試験の候補。

## 検証

- 専用PostgreSQLの `cancellation_admission_is_atomic_and_preserves_pending_safety` が1件成功。失敗・スキップ0件。通常命令にRepository IDがなくても既存Safety処理がSTOPを1件保存すること、複数Repositoryがあれば取消しを拒否し状態を保持すること、停止済みWAITINGは命令を増やさず取り消せることを確認した。
- Rustのフォーマット、候補全体の対象テストを含むClippy、基準tree `ce546746` へのパッチ適用検査が成功。試験済みの取消しコードと関連処理が統合候補でも同一であることを確認した。
- CI候補のYAMLを解析し、既存のRust検証に専用DB試験を追加した。旧取消し試験2件は引き続き選択される。

## Findings

- 旧版は通常命令にRepository IDがない場合でもCANCELINGへの遷移を保存できた。今回の修正で不確実な停止先を使うことを防ぐ。 [先行候補とレビュー](20261208T123854Z-coordinator-rust-cancel-admission-candidate.md)
- 旧公開経路との照合では、旧・新の内部取消しに対する公開入口を特定していない。今回の実DB証拠は内部受付からSTOP保存まで。

## Follow-up

- 統合候補のRust必須CIと残る旧取消し試験の条件を確認する。
