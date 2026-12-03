# AWOP-05-08-C3: 資源制限・起動前Probe

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-21、20.1共通安全確認
- 親チケット：AWOP-05-08
- 依存：AWOP-05-08-C0、AWOP-05-08-C1、AWOP-05-08-C2

## Write Scope

- `src/local-runner/resource-limits.ts`（CPU／Memory／実行時間のPolicy、起動前probe、fail-closedなdisabled理由）
- `tests/unit/awop-05-08-resource-limits-probe.test.ts`
- `tests/integration/awop-05-08-resource-limits-probe.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-08-C3/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/main.ts`、`src/local-runner/task-execution.ts`、C0〜C2の既存Policy実装、Credential Store／Keychain、Transport、Schema／Migration、`package.json`、Ticket statusは変更しない。C3は既存Process Groupの停止契約とC0〜C2のPolicyを再利用し、資源Policy・起動前probe・disabled判定を実装する。実Runner Task起動経路へのComposite接続、新しいprivileged helper／Firewall／Network Extension、実外部接続、実Credential、配布・署名・notarizationは`AWOP-05-08-I1`または後続Release Evidenceで扱う。

## 目的

C0〜C2のProcess HostへCPU、Memory、実行時間上限と起動前の制限probeを追加し、必要な安全境界が成立しないRunnerではTaskを開始しない。

## 対象

- [x] CPU上限を適用する
- [x] Memory上限を適用する
- [x] 実行時間上限を適用する
- [x] 起動前にprocess／Path／egress／資源制限の成立可否をprobeする
- [x] probe失敗時のdisabled理由を記録する
- [x] Timeout時にC0のprocess group停止へ接続する
- [x] 実macOS上で制限とprobeを統合検証する

## 対象外

- 第三者の未知Repositoryを安全に実行する保証
- Git Finalizer
- Provider Account Credential保存

## 受け入れ条件

- [x] CPU、Memory、実行時間上限が子／孫processを含む実行単位へ適用される
- [x] 制限probeが失敗したRunnerでは対象Taskを開始しない
- [x] disabled理由から不足している安全境界を識別できる
- [x] Timeout時にprocess group全体へ停止を指示できる

## 検証

- [x] Unit Test：資源Policy、probe判定、disabled理由
- [x] 実macOS Integration Test：CPU、Memory、Timeout、probe
- [x] 制限未成立状態でTask開始できないことの否定Test

## 実装メモ

Spikeで不成立だった方式をFallbackとして残さず、AWOP-05-01で成立確認済みの機構だけをprobe対象とする。

## Coordinator受入判定（2026-09-01）

- Attempt 1を収集し、`completed` Report、担当Summary、実差分を確認した。Write Scopeどおり、Resource Policy／Probe Source、Unit／Integration Test、Summaryだけが追加されている。
- CPU／Memory／実行時間のbounded Policy、起動前Probe、未検証時のfail-closed `DISABLED` Gate、disabled理由、C0 Process Groupへの制限付き起動／Timeout停止接続、child／grandchild継承を確認した。
- Coordinator側でもRunner／Spike typecheck、C3 Unit 5件、Integration 4件、対象Lint、`git diff --check`を確認した。Worker側のRunner／Spike compiled buildとcompiled Unit Testも成功している。
- 本TicketはPolicy／ProbeとProcess Group接続の完了を示す。`main.ts`を含む実Runner Task起動経路へのComposite接続は`AWOP-05-08-I1`で扱い、C3完了をProduction Runnerの有効化とは扱わない。別macOS版、別User／権限、Production Capacity、Release署名／配布Evidenceは後続Gateに残す。
- 上記により本Ticketを`DONE`へ更新する。親`AWOP-05-08`は実Runner経路統合I1が残るため`IN_PROGRESS`のままとする。
