# AWOP-05-08-I1-R5: Durable Operation Journal Ingress接続

- 状態：BACKLOG
- 優先度：P0
- 見積もり：4人日（PRレビュー追補。I1標準工数へ二重計上しない）
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.6、[09 Interface and Artifacts](../../../requirements/09-interface-and-artifacts.md) 節15.1
- 対応AC：AC-08、AC-21、20.1共通安全確認
- 親チケット：AWOP-05-08-I1
- 依存：AWOP-05-08-I1-R3、AWOP-05-06、AWOP-05-06-C0〜C3
- 発生元：PR #81 再レビュー High 2

## 目的

authenticated Task ingressの副作用開始前後を既存のdurable `OperationJournal`へ接続し、Runner再起動後も同じOperationを二重実行せず、保存済みResultを返す。process-memory Mapを永続化Journalの代替にしない。

## Write Scope

- `src/local-runner/runner-task-ingress.ts`
- `tests/unit/awop-05-08-runner-boundary-composition.test.ts`
- `tests/integration/awop-05-08-runner-boundary-composition.test.ts`
- `implementation-tasks/summaries/AWOP-05-08-I1-R5/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存`src/local-runner/operation-journal.ts`、Journal Schema／Migration、Control Server API、Transport／Session本体、Task execution boundary、main.ts、Lease／Checkpoint、Credential Store／Keychain、Package、Ticket statusは変更しない。Journal APIの不足を推測で拡張せず、追加契約が必要な場合はCoordinatorへ返す。

## 対象

- [ ] authenticated ingressがchild／Cancel等の副作用を開始する前にdurable Intentを記録する
- [ ] terminal Resultをdurable Journalへ記録し、同じOperation IDと同じpayloadは保存済みResultを返す
- [ ] 同じOperation IDでpayloadが異なる場合は副作用開始前に拒否する
- [ ] Runner process再生成後も`STARTED`／`UNKNOWN`を既存recovery契約に従って扱い、無条件の再実行をしない
- [ ] process-memory dedupeはdurable Journalの補助に限定し、唯一の重複防止にしない

## 受け入れ条件

- [ ] 同一`operationId`＋同一payloadをRunner再起動後に再受信すると、childを二度起動せず保存済みResultを返す
- [ ] 同一`operationId`＋異なるpayloadは実行前に拒否する
- [ ] Intentまたはterminal Resultの保存失敗時はTaskを成功扱いにせず安全停止する
- [ ] `STARTED`／`UNKNOWN`の既存Journal状態を無条件に再実行せず、後続recoveryへ委譲する
- [ ] Journalの既存責務を重複実装せず、Operation ID／payload digestの契約を維持する

## 検証

- [ ] Journal接続のUnit Test
- [ ] Runner再起動を含むdurable replay／payload mismatch Integration Test
- [ ] Intent／Result保存失敗と`STARTED`／`UNKNOWN`否定Test
- [ ] 対象Typecheck、ESLint
- [ ] `git diff --check`

## 対象外

- Operation Journal本体、Schema／Migration、Control Server outbox
- Production entrypointのwire構成（AWOP-05-08-I1-R4）
- Lease watchdog、Checkpoint保存、process停止（AWOP-05-09-C1）

