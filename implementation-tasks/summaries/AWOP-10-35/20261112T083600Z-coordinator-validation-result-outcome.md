# Validation Resultのエラー整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 局所変更済み、実DB検証待ち
- Execution Repository: control-plane

## 実行結果

検証結果の独自エラー生成と登録による識別を取り除き、不正理由を検証結果として渡すようにした。従来のthrow境界は通常のErrorを使用する。受付時の固定診断コード、入力検査順、Project境界と保存前の拒否を維持した。

## 変更Path

- `src/control-server/workflow/validation-result/validation-result-contract.ts`
- `src/control-server/workflow/validation-result-acceptance/validation-result-acceptance-input.ts`
- `tests/unit/awop-04-06-d1-validation-result-gate.test.ts`
- `tests/unit/awop-04-06-d2-verifier-integration.test.ts`

## 検証

- 型検査、対象Lint、受付を含む単体26件、および関連ワークフローの単体74件: 成功。追加の一時比較で正常値、不正理由の優先順位と読込順を変更前と照合した。
- 入力処理はtransaction開始前に実行される。独立レビューで具体的な回帰は見つからなかったが、実DB上の再送・stale・rollbackは最終検証まで未確認。既存の実DBテストに再送とstaleの確認がある。
- 反映後のファイル一致と`git diff --check`: 成功。
