# AWOP-05-09-C0: Checkpoint Schemaとatomic保存

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6
- 対応AC：AC-07、AC-08、AC-17、AC-18
- 親チケット：AWOP-05-09
- 依存：AWOP-05-05、AWOP-05-06

## Write Scope

- `src/local-runner/checkpoint.ts`（新規）
- `tests/unit/awop-05-09-checkpoint-state.test.ts`（新規）
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-09-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/operation-journal.ts`、`src/local-runner/process-group.ts`、`src/local-runner/transport-session.ts`、Server側Checkpoint Metadata永続化、Prisma Schema／Migration、既存Test、`package.json`、既存tsconfig、新しいTicket固有tsconfig、Ticket statusは変更しない。既存のOperation／Execution／Runner Identity型を参照し、Checkpointのローカル契約とatomic保存・checksum検証を単一Moduleへ閉じる。追加Pathが必要な場合は実装を広げずCoordinatorへ返す。

## 目的

Task再開に必要なCheckpointをversion・checksum付きでatomicに保存し、破損を検出できるようにする。

## 対象

- [x] Task、Execution、内部工程、Contract、Evidence、Git状態、Command、次作業を保存する
- [x] Checkpoint versionとchecksumを定義する
- [x] atomic更新と破損検出を実装する

## 対象外

- Lease watchdogとprocess停止
- 再接続時の照合

## 受け入れ条件

- [x] 部分書込みCheckpointを有効として読まない
- [x] 再開に必要なIdentityとGit状態を一つのCheckpointから取得できる
- [x] checksum不一致をWAITING候補として識別できる

## 検証

- [x] Checkpoint Schema、checksum、atomic更新のUnit Test

## Coordinator Review

- Worker-2のattempt-3 `completed` Reportを`_collect`し、実差分が`src/local-runner/checkpoint.ts`と専用Unit TestだけでWrite Scope内にあること、SummaryとValidation結果を確認した。
- 専用Unit Test 9件、`npm run typecheck:runner`、対象2ファイルのESLint、`git diff --check`が成功していることを確認した。
- Checkpointは必須のTask／Execution／Runner／Session Identity、Contract／Evidence／Git／Command状態、要約・判断・次作業をversion付きで保持し、SHA-256 checksum不一致と不正StorageをWAITING候補へ分類する。temporary fileからrenameするatomic保存で既存Checkpointを保持する。
- 未解決Blockerなし。fsync相当の電断耐久性、後続C1〜C3とのComposition、実filesystem障害注入は後続Integration／障害試験へdeferし、本TicketのACを阻害しない。

## Coordinator再確認記録（2026-09-06）

C0のcompleted Summaryは保持するが、Result Commitが未Commitであり、再開前main（`4059a13`）に本TicketのWrite Scopeである`src/local-runner/checkpoint.ts`と`tests/unit/awop-05-09-checkpoint-state.test.ts`が存在しないことを確認した。したがって、過去のDONE記録だけでは現SnapshotのACと実差分を証明できず、C0をBACKLOGへ戻して再実装・再検証する。旧Summaryは履歴として参照し、今回の受入は新しい実差分と局所Validationで行う。
