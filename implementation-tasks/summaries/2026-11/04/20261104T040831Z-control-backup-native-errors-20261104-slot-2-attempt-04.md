# control-backup-native-errors-20261104 実行Summary

- Task: control-backup-native-errors-20261104
- Worker: slot-2
- Attempt: c280458a-1d28-40d4-9337-338a29a8d33b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T04:08:31.405Z

## 実行結果

公開 Restore 関数が検証失敗時に Promise を reject するよう修正し、Retention 側の失敗分類を維持しました。対象テストは 28 件中 27 件成功し、残る 1 件は別範囲の Backup Generation にある依存関係で失敗しました。型検査は完了していません。

## 変更Path

- src/control-server/backup/backup-restore.ts
- src/control-server/backup/backup-retention.ts
- tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts

## 検証

- JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts tests/unit/awop-10-04-c1-restore-waiting-relogin.test.ts: 28 件中 27 件成功、1 件失敗。既存テストが Backup Generation の削除済み isBackupGenerationError を呼び出して TypeError になった。Restore の拒否、safety marker、Retention の対象ケースは成功。
- npm run typecheck:control-plane-tests: 長時間出力がなく、完了前に中断したため未検証。終了コード 130。
- ./node_modules/.bin/eslint src/control-server/backup/backup-restore.ts src/control-server/backup/backup-retention.ts tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts: 成功。
- git diff --check -- src/control-server/backup/backup-restore.ts src/control-server/backup/backup-retention.ts tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts: 成功。

## Findings

- 報告（未検証）: 破損 payload、不正な Project scope、異なる restore generation が副作用前に拒否されることを対象テストで確認した。
- 報告（未検証）: 依存先の例外フィールドを Retention の分類に使用せず、Restore 内部の検証結果で分類する。
- 報告（未検証）: 対象ファイルの構成と不要な旧経路を確認した。Restore と Retention の接続に必要な変更を既存ファイルに収め、分割は行っていない。
- 報告（未検証）: 実 DB、socket、browser、実際の Restore は指定に従い未実行。
- 報告（未検証）: プロセス状態の確認は権限拒否された。

## Follow-up

- Backup Generation の変更担当で、既存テストの isBackupGenerationError 依存を解消し、失敗した対象テストを再実行する。
- 統合時に scoped typecheck を完了し、指定された grouped final verification を実施する。
