# AWOP-10-05: Runner再認証と状態照合

- 状態：DONE
- 優先度：P0
- 見積もり：8人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18.3
- 対応AC：AC-08、AC-17
- 依存：AWOP-05-09、AWOP-10-04

## 目的

Restore後のRunnerを再認証し、Local状態とServer状態を照合してから実行を再開する。

## 対象

- [x] Runner IDを維持した再認証と新Credential発行を実装する
- [x] Checkpoint、Journal、Worktree、Local Git、Remoteを照合する
- [x] 差異ごとのWAITING理由と復旧手順を保存する

## 対象外

- 別Runnerへの自動移行
- 照合不能なGit操作の自動再実行

## 受け入れ条件

- [x] 再認証前のRunnerからCommandを開始できない
- [x] 照合完了までCommit、Push、PRを開始しない
- [x] 結果不明の外部Git操作を観測で確認する

## 検証

- [x] Credential再発行Test
- [x] WorktreeとRemote差異のTest
- [x] Runner再接続中の重複Command Test

## 実装メモ

通常再接続のReconcilerを再利用し、Restore専用の別実装を作らない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-10-05-C0](./AWOP-10-05-C0-runner-reauth-credential.md) | 4 | 親の先行依存 | DONE |
| [AWOP-10-05-C1](./AWOP-10-05-C1-runner-reconcile-git-waiting.md) | 4 | C0 | DONE |

合計8人日。C0→C1の順で進め、通常Reconcilerを再利用する。

## Coordinator受入記録（2026-09-21）

- C0の受入記録と、C1の`worker-host/worker-1/AWOP-10-05-C1/attempt-01/coordination-report.json`を確認し、`_collect AWOP-10-05-C1`後にRunnerの実差分が各子TicketのWrite Scope内であることを確認した。
- C0のCredential再発行・Runner ID維持・再認証前Command拒否、C1のCheckpoint／Journal／Worktree／Local Git／Remote照合、WAITING理由・復旧手順の保存、照合完了前のTask／Finalizer遮断、結果不明Git操作の観測のみを専用Testと差分で確認した。C1のUnit／Integration 3件と`git diff --check`は成功した。
- Runtime全体の`npm run typecheck`／`npm test`には、既存のProtocol依存関係不一致による失敗が残るが、Workerの対象TypeScript検証ではC1由来の診断はなかった。これは親固有の受入条件を阻害しない既存環境問題として記録する。
- AWOP-10-05の親ACと必要検証を確認し、親を受入可能と判定した。
