# AWOP-02-09 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v4`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T09:35:44Z

## 実行結果

Control Plane `f9c1ecf` を基準に、同じProjectで登録解除後にSSH別名から再登録する試験をRustに加えた。新しいRepository ID、無効化済みの旧レコード、登録・解除・再登録の監査順序を照合した。正式な復元処理で世代を進めた後、旧Browser Sessionで登録と解除を要求し、どちらも拒否され、Repositoryと監査が変わらないことを確認した。

## 変更Path

- `crates/awop-control-plane/src/browser_repository_ownership_test.rs`
- `.github/workflows/ci.yml`

## 検証

- 隔離PostgreSQLに `awop-db apply-local` でMigrationを適用し、`repository_reregistration_audits_history_and_rejects_pre_restore_sessions` の指定実行は1件成功・失敗0・スキップ0。
- Rust Clippy、CIのYAMLとシェル構文、基準ツリーへのパッチ適用検査は成功。

## Findings

- 復元がリクエストの入口より前に起きたときの公開HTTP経路を確認した。認可後に復元された場合の保存直前の挙動と、旧内部Repository試験の拒否監査は未照合。

## Follow-up

- 他のG2回帰と同じPR候補に含めた。必須CIへ反映されるまで旧Repository所有権ゲートを維持する。
