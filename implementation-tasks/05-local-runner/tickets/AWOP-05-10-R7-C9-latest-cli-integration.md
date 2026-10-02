# AWOP-05-10-R7-C9: 最新mainのCLIとApp初回設定の競合解消

- 状態：DONE
- Group Branch：coordination/awop-runner-download-20261001
- 親：AWOP-05-10-R7
- 所有Repository：awop-runner
- 優先度：P1
- 依存：AWOP-05-10-R7-C0（DONE）、最新main c9a977aを取り込み済み
- 見積もり：0.25人日

## 目的

利用者の最新main取り込み依頼を実行し、autostashでApp初回設定の差分を保持した結果、cli.ts/main.tsが競合した。最新mainのTask受領・Coordinator・判断回答・復旧処理と、受入済みR7のprivate App onboarding入口と共有登録操作を両方保持する。新機能は追加しない。Workerは製品競合解消を担当する。

## Write Scope

- `src/runtime/cli.ts`
- `src/runtime/main.ts`

## 受け入れ条件

- [x] 2ファイルの競合を解消し、最新CLI Task処理とApp導入・登録の双方を維持
- [x] 既存対象App onboarding UnitとCLI入口の関連テスト、型検査を確認
- [x] 差分検査とCoordinatorの通常Repository統合への引渡し

## 制約

既存未Commit成果を削除しない。Git操作・Commit・外部通信・署名・実機installはWorker範囲外。通常Runnerにも同じ2ファイルのautostash競合があり、Coordinatorが成果を移す。package/Protocol pinは最新mainのまま維持。テスト追加・全面リファクタリング・全Test/Native再Buildは不要。最新Task Coordinator処理を削って旧runRunnerShellに戻す解消は禁止。

## attempt 02：固定依存を更新済み

Coordinatorが最新mainのlockfileに従いnpm ciを実行し成功（4 package追加）。ProtocolのTask CLI API不足は古いnode_modulesが原因。pin変更は不要。競合解消済みSourceを保持し、型検査と既存onboarding/CLI入口の最小関連テストを実行してcompleted Reportへ進む。新規テスト不要。

## Coordinator最終受入Evidence

最新main c9a977aのCLI Task処理とR7 App導入処理を両方保持した差分を確認。固定Protocol 862ba4eのdistを用意し、型検査と既存関連Unit 41/41・失敗/skipなし、競合マーカーなし、diff確認が成功。通常Runnerへ統合済み。既存CLI復旧案内は補助経路でありApp導入にTerminal操作を要求しない。
