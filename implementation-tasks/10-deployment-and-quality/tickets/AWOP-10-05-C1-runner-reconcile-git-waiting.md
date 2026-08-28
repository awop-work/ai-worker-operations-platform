# AWOP-10-05-C1: Runner状態照合とGit WAITING

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18.3
- 対応AC：AC-08、AC-17
- 親チケット：AWOP-10-05
- 依存：AWOP-10-05-C0

## 目的

Checkpoint、Journal、Worktree、Local Git、Remoteを照合し、差異はWAITING理由と復旧手順へ変換する。

## 対象

- [ ] Local／Server状態を照合する
- [ ] 差異ごとのWAITING理由を保存する
- [ ] 結果不明Git操作を観測で確認する
- [ ] 照合完了までCommit／Push／PRを禁止する

## 受け入れ条件

- [ ] 別Runnerへ自動移行しない
- [ ] 不明Git操作を自動再実行しない
- [ ] 照合完了前にFinalizer操作を開始しない

## 検証

- [ ] Worktree／Remote差異・重複Command Test
