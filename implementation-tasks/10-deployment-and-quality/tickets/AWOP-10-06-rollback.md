# AWOP-10-06: RollbackとMigration障害

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：8人日
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：Release Readiness
- 依存：AWOP-10-02

## 目的

Application更新またはMigration失敗時に、検証済みReleaseへ安全に戻せるようにする。

## 対象

- [ ] Application RollbackとDB復旧の判断条件を分ける
- [ ] 非互換Migration前のBackupと停止手順を作る
- [ ] Rollback後のHealth Checkと状態照合を実装する

## 対象外

- 任意Version間の無停止Downgrade
- Data Model変更を隠す自動変換層

## 受け入れ条件

- [ ] 直前のRelease Candidateへ手順どおり戻せる
- [ ] Rollback後に古いApplicationと新Schemaの不整合を残さない
- [ ] 失敗原因と復旧結果をAuditへ記録する

## 検証

- [ ] Application起動失敗Test
- [ ] Migration途中失敗Test
- [ ] Rollback後の回帰Test

## 実装メモ

公開ベータで必要な直前ReleaseへのRollbackだけを保証する。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-10-06-C0](./AWOP-10-06-C0-rollback-policy-backup.md) | 4 | AWOP-10-02 | DONE |
| [AWOP-10-06-C1](./AWOP-10-06-C1-rollback-exercise-audit.md) | 4 | C0 | IN_PROGRESS |

合計8人日。C0→C1の順で進め、直前ReleaseへのRollbackだけを保証する。
