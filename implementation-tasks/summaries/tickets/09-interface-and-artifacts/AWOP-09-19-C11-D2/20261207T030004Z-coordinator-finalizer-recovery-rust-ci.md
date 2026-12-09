# AWOP-09-19-C11-D2 実行Summary

- Worker: `coordinator`
- Attempt: G2の配布版Finalizer復旧試験
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-12-07T03:00:04Z

## 実行結果

Staging配布元のRust Control Plane `80a6048` で、旧割当の確認、結果不明の報告、手動再開、再開証拠の改変拒否を既存の隔離DB試験で確認した。全4件成功。CI候補では既存fixtureの複製ごとに1件を選択し、実際の成功行を確認する。

## 変更Path

- `.github/workflows/ci.yml`

## 検証

- PR #178のRust CI `47727797991` の実行記録で、従来から選択されていたFinalizer試験5件の成功と、追加対象4件が実行対象外であることを確認した。
- 配布元のソースからRustのテストバイナリをビルドし、既存のローカルPostgreSQL 16の専用DBへ81件のMigrationを適用した。既存Finalizer fixtureを一度作成し、結果を永続化する各ケースに新しい複製を使った。
- `finalizer_recovery_confirm_and_read_observe_only_the_expired_old_assignment`、
  `finalizer_recovery_observes_reported_unknown`、
  `finalizer_recovery_prepares_manual_resume`、
  `finalizer_resume_requires_intact_evidence` が各1件成功した。スキップは0件。

## Findings

- 配布元で4件の動作が成立した証拠を得た。CI候補に追加した4件のGitHub Actions実行と取り込みは未確認。

## Follow-up

- PR CIで4件の実行と成功を確認する。署名済みRunnerとStaging間の実機確認はG1の記録に従う。
