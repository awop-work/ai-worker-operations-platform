# AWOP-05-06-C2: 冪等受信とResult再送

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6
- 対応AC：AC-08、20.1共通安全確認
- 親チケット：AWOP-05-06
- 依存：AWOP-05-06-C0、AWOP-05-06-C1

## Write Scope

- `src/local-runner/operation-journal.ts`（C1のIntent／Result lifecycleを引き継ぐ冪等受信・Result再送の変更だけ）
- `tests/unit/awop-05-06-idempotent-receive-replay.test.ts`（新規）
- `tests/integration/awop-05-06-result-replay-persistence.test.ts`（新規）
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-06-C2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/main.ts`、Transport／Session、Credential Store／Keychain、Server側Command Outbox、Git実状態Reconcile、crash／disk障害注入、既存C0／C1 Test、既存Ticket／Summary、Prisma Schema／Migration、`package.json`、既存tsconfig、新しいTicket固有tsconfig、Ticket statusは変更しない。既存のOperation Journal lifecycleとidentity／persistence境界を再利用し、追加Scopeが必要な場合は実装を広げずCoordinatorへ返す。

## 目的

同じOperationの再送を副作用の再実行ではなく保存済みResultの返却へ変換し、異内容再送を拒否する。

## 対象

- [x] 同じoperation IDと同じpayload hashを重複受信として判定する
- [x] 完了済みOperationは保存済みResultを再送する
- [x] 同じoperation IDでpayloadが異なる要求を実行前に拒否する
- [x] 失効Execution、旧Session、旧復元世代を再送対象から除外する

## 対象外

- process crashとdisk errorの障害注入
- Git UNKNOWNの実状態照合

## 受け入れ条件

- [x] 同一Operationの再受信で副作用を繰り返さない
- [x] 異内容再送を状態変更前に拒否する
- [x] staleなExecution、Session、復元世代のResultを返さない

## 検証

- [x] payload正規化と重複判定のUnit Test
- [x] Result再送のIntegration Test
