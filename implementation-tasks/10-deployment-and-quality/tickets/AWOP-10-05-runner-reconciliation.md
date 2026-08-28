# AWOP-10-05: Runner再認証と状態照合

- 状態：TODO
- 優先度：P0
- 見積もり：8人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18.3
- 対応AC：AC-08、AC-17
- 依存：AWOP-05-09、AWOP-10-04

## 目的

Restore後のRunnerを再認証し、Local状態とServer状態を照合してから実行を再開する。

## 対象

- [ ] Runner IDを維持した再認証と新Credential発行を実装する
- [ ] Checkpoint、Journal、Worktree、Local Git、Remoteを照合する
- [ ] 差異ごとのWAITING理由と復旧手順を保存する

## 対象外

- 別Runnerへの自動移行
- 照合不能なGit操作の自動再実行

## 受け入れ条件

- [ ] 再認証前のRunnerからCommandを開始できない
- [ ] 照合完了までCommit、Push、PRを開始しない
- [ ] 結果不明の外部Git操作を観測で確認する

## 検証

- [ ] Credential再発行Test
- [ ] WorktreeとRemote差異のTest
- [ ] Runner再接続中の重複Command Test

## 実装メモ

通常再接続のReconcilerを再利用し、Restore専用の別実装を作らない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-10-05-C0](./AWOP-10-05-C0-runner-reauth-credential.md) | 4 | 親の先行依存 | TODO |
| [AWOP-10-05-C1](./AWOP-10-05-C1-runner-reconcile-git-waiting.md) | 4 | C0 | TODO |

合計8人日。C0→C1の順で進め、通常Reconcilerを再利用する。
