# ワークフロー継続の失敗処理整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 局所変更済み、実DB検証待ち
- Execution Repository: control-plane

## 実行結果

継続処理の各stepで独自プロパティを付けたErrorを生成する方法を廃止し、失敗したstepと内部原因を判定結果として返すようにした。受付トランザクションは失敗結果を受けてrollbackし、通信側は従来の固定診断と一時障害／拒否の区別を維持する。再計画内のCheckpoint失敗も従来の外側・内側の分類を保持する。

## 変更Path

- `src/control-server/workflow/task-workflow-production-continuation.ts`
- `src/control-server/runner-transport/task-transport.ts`
- `tests/unit/awop-04-13-result-continuation.test.ts`
- `tests/integration/awop-04-13-result-continuation.test.ts`

## 検証

- 型検査、対象Lint、関連単体75件、追加後の継続処理単体42件: 成功。模擬トランザクションで受付と復旧のstep失敗、Result・Evidence・acknowledgementのrollback、および競合と通常失敗の通信分類を確認した。
- 実DBのExplore rollbackテストを戻り値に合わせ、再計画中のCheckpoint障害について受付・復旧・Claim／Lease・履歴を含むDB状態・非公開原因を確認するテストを用意した。実DBでは未実行であり、最終検証時に実施する。
- 独立レビューの指摘に基づき、受付／復旧の実コールバックを使うテストと、エラーメッセージ・スタックの非公開確認を追加した。反映ファイルとの一致と`git diff --check`は成功。
- 再計画にネストしたCheckpoint内の競合は、変更前から外側の失敗として分類されている。今回のリファクタリングではこの既存動作を変更していない。
