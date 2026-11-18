# control-backup-native-errors-20261104 実行Summary

- Task: control-backup-native-errors-20261104
- Worker: slot-3
- Attempt: 8493694e-bee1-49f7-88f7-943ac13424eb
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T19:36:53.053Z

## 実行結果

Restore のエラー識別機構を削除し、Retention が事前検証の拒否と実行時失敗を区別する戻り値を導入した。実装と対象テストは更新済みだが、型検査は未完了。

## 変更Path

- src/control-server/backup/backup-restore.ts
- src/control-server/backup/backup-retention.ts
- tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts
- tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts
- tests/integration/awop-10-04-c1-restore-waiting-relogin.test.ts

## 検証

- JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts tests/unit/awop-10-04-c1-restore-waiting-relogin.test.ts: 25件成功。追加した世代不一致テストを含む Retention テストは、その後の再実行で12件成功。
- JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts: 合成データによる4件が成功。
- npx eslint src/control-server/backup/backup-restore.ts src/control-server/backup/backup-retention.ts tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts tests/integration/awop-10-04-c1-restore-waiting-relogin.test.ts: 成功。テスト追加後、変更したテストの lint も再実行して成功。
- git diff --check -- src/control-server/backup/backup-restore.ts src/control-server/backup/backup-retention.ts tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts tests/integration/awop-10-04-c1-restore-waiting-relogin.test.ts: 成功。
- npm run typecheck:control-plane-tests: 長時間出力がなかったため中断。終了コード130で、型検査は未完了。

## Findings

- 報告（未検証）: ポートが整合性エラーを装う code を付けて例外を投げても、Retention が実行時失敗として分類することをテストした。
- 報告（未検証）: 既存の広範な未コミット変更を保持した。Generation と Capture のエラー群は対象外として維持した。
- 報告（未検証）: 対象実装内の旧 Restore エラー識別子と直接参照を確認して除去した。復元・保持の既存ファイルに変更を収め、分割は行っていない。
- 報告（未検証）: 実 DB、ソケット、ブラウザーの検証は依頼どおり実施していない。

## Follow-up

- 最終グループ検証で型検査を完了し、必要な専用 DB・ソケット・ブラウザー検証を実施する。
