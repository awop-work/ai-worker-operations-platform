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
- `implementation-tasks/summaries/AWOP-05-09-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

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

Report、Summary、実差分を突合し、CheckpointのIdentity／Git状態／Command／次作業保存、version／checksum、atomic temporary fileとrename、partial storage／checksum不一致のWAITING候補分類が本TicketのWrite Scope内で実装されていることを確認した。専用Unit Test 9/9、`npm run typecheck:runner`、対象ESLint、`git diff --check`が成功している。Repository全体回帰と後続C1〜C3とのcompositionはIntegration Gate／PR CIへ委譲する。
