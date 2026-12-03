# AWOP-09-02-C1: Command再送とResult stale guard

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.1
- 対応AC：AC-08、AC-13、AC-17、20.1
- 親チケット：AWOP-09-02
- 依存：AWOP-09-02-C0、AWOP-05-06

## 目的

未通知Commandを同じOperationとして再送し、Runnerの保存済みResultを再取得しながらstale Resultを状態適用から除外する。

## 対象

- [ ] 未通知Commandを再送する
- [ ] Runnerの保存済みResultを再取得する
- [ ] 同じID・同じ内容の再送を冪等化する
- [ ] 古いExecution、Session、復元世代のResultを拒否する

## 受け入れ条件

- [ ] 再送で副作用が増えない
- [ ] stale Resultを現在状態へ適用しない
- [ ] 異内容Operationを拒否しAuditへ残せる

## 検証

- [ ] 重複、逆順、遅延Result Integration Test

## Write Scope

- `src/control-server/persistence/command-outbox/command-replay-contract.ts`：Command再送とstale Result判定のContractを追加する
- `src/control-server/persistence/command-outbox/command-replay-repository.ts`：未通知Commandの再送候補、Operation／Payload同一性、Execution／Session／復元世代のGuardを追加する
- `src/control-server/persistence/command-outbox/command-result-repository.ts`：保存済みOperationResultの再取得と現在状態への適用判定を追加する
- `src/control-server/persistence/command-outbox/command-outbox-repository.ts`：C0の不変条件を維持したC1再送読取／Result接続の最小追加だけを許可する
- `src/control-server/persistence/command-outbox/index.ts`：C1公開Contractの最小Exportだけを追加する
- `src/control-server/audit/audit-event-store.ts`：異内容Operation拒否のAudit接続を追加する必要がある場合に限る
- `tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts`
- `tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-02-C1/`：Worker Summaryだけ

既存のC0 Schema／Migration、Command Outboxの基本作成・Project Scope、Runner transport、Git通知（C2）、Request／Task-stateは変更対象外とする。既存Schemaの`OperationResult`を再利用し、C1専用Migrationは追加しない。Audit接続を追加する場合も安全なMetadataだけを扱う。

## Group実行Context（2026-09-11）

- Canonical Group：`AWOP-09-02`
- Integration target：`awop-control-plane:main`（開始Base `b32fc9eff6fea139efd9586fff047f86758ab2e1`）
- Group Branch：`coordination/awop-03-03-04-01-09-02`、所有者はCoordinator
- Group Worktree：Agent Tooling管理の`control-plane` Session Worktree
- Child：`AWOP-09-02-C1`。C0は受入済みで、C1受入後にC2、続いて親の統合受入を行う
- 並行境界：Command replay／Result stale guardだけを変更し、Request／Task-state、D1、C0 Migration、Git通知C2のScopeには触れない
