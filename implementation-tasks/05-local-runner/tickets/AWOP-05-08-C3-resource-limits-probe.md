# AWOP-05-08-C3: 資源制限・起動前Probe

- 状態：IN_PROGRESS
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
- `implementation-tasks/summaries/AWOP-05-08-C3/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/main.ts`、`src/local-runner/task-execution.ts`、C0〜C2の既存Policy実装、Credential Store／Keychain、Transport、Schema／Migration、`package.json`、Ticket statusは変更しない。C3は既存Process Groupの停止契約とC0〜C2のPolicyを再利用し、資源Policy・起動前probe・disabled判定を実装する。実Runner Task起動経路へのComposite接続、新しいprivileged helper／Firewall／Network Extension、実外部接続、実Credential、配布・署名・notarizationは`AWOP-05-08-I1`または後続Release Evidenceで扱う。

## 目的

C0〜C2のProcess HostへCPU、Memory、実行時間上限と起動前の制限probeを追加し、必要な安全境界が成立しないRunnerではTaskを開始しない。

## 対象

- [ ] CPU上限を適用する
- [ ] Memory上限を適用する
- [ ] 実行時間上限を適用する
- [ ] 起動前にprocess／Path／egress／資源制限の成立可否をprobeする
- [ ] probe失敗時のdisabled理由を記録する
- [ ] Timeout時にC0のprocess group停止へ接続する
- [ ] 実macOS上で制限とprobeを統合検証する

## 対象外

- 第三者の未知Repositoryを安全に実行する保証
- Git Finalizer
- Provider Account Credential保存

## 受け入れ条件

- [ ] CPU、Memory、実行時間上限が子／孫processを含む実行単位へ適用される
- [ ] 制限probeが失敗したRunnerでは対象Taskを開始しない
- [ ] disabled理由から不足している安全境界を識別できる
- [ ] Timeout時にprocess group全体へ停止を指示できる

## 検証

- [ ] Unit Test：資源Policy、probe判定、disabled理由
- [ ] 実macOS Integration Test：CPU、Memory、Timeout、probe
- [ ] 制限未成立状態でTask開始できないことの否定Test

## 実装メモ

Spikeで不成立だった方式をFallbackとして残さず、AWOP-05-01で成立確認済みの機構だけをprobe対象とする。
