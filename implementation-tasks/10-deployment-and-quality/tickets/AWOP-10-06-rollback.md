# AWOP-10-06: RollbackとMigration障害

- 状態：DONE
- 優先度：P0
- 見積もり：8人日
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：Release Readiness
- 依存：AWOP-10-02

## 目的

Application更新またはMigration失敗時に、検証済みReleaseへ安全に戻せるようにする。

## 対象

- [x] Application RollbackとDB復旧の判断条件を分ける
- [x] 非互換Migration前のBackupと停止手順を作る
- [x] Rollback後のHealth Checkと状態照合を実装する

## 対象外

- 任意Version間の無停止Downgrade
- Data Model変更を隠す自動変換層

## 受け入れ条件

- [x] 直前のRelease Candidateへ手順どおり戻せることを局所異常注入で確認する
- [x] Rollback後に古いApplicationと新Schemaの不整合を残さない
- [x] 失敗原因と復旧結果をAuditへ記録する

## 検証

- [x] Application起動失敗Test
- [x] Migration途中失敗Test
- [x] Rollback後の回帰Test

## 実装メモ

公開ベータで必要な直前ReleaseへのRollbackだけを保証する。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-10-06-C0](./AWOP-10-06-C0-rollback-policy-backup.md) | 4 | AWOP-10-02 | DONE |
| [AWOP-10-06-C1](./AWOP-10-06-C1-rollback-exercise-audit.md) | 4 | C0 | DONE |

合計8人日。C0→C1の順で進め、直前ReleaseへのRollbackだけを保証する。

## PR反映（2026-09-29）

[通常PR #212](https://github.com/awop-work/ai-worker-operations-platform/pull/212)は`main`へMerge済み（Merge Commit `3897659164b7bcef8d6a1648127d8ba7f4cef6c2`）。これでDeploy Scriptと局所Testは仕様Repositoryの`main`に入った。C1の実Staging検証と親の受け入れ条件は未完了のため、親とC1の状態は`IN_PROGRESS`を維持する。

許可を受けた[GitHub Actions Run #36522203009](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/36522203009)でControl Planeのみ通常Staging Deployが成功した。新ReleaseのServiceは`active`、Healthは200、Migrationは事前／事後とも`up-to-date`で適用0件。新Rollback処理の失敗経路はまだ実機で検証していないため、親の受入は継続する。

運用者は2026-09-29、まれな障害の実Staging注入を受入条件から外し、コードの正常動作を十分に検証できれば完了としてよいと決定した。C0の復旧判断とBackup Gate、C1の実Deploy Scriptを使った局所異常注入47件、PR #212反映後の通常Staging Deploy成功、Health／Migration／成功Auditを合わせて親ACを確認した。実機での故障注入と自動Rollbackは未実施であり、実施済みとは記録しない。
