# AWOP-05-08-C0: Process Group起動・停止境界

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-21、20.1共通安全確認
- 親チケット：AWOP-05-08
- 依存：AWOP-05-01、AWOP-05-07

## 目的

AWOP-05-01で採用した方式をRunnerへ組み込み、AI CLIとRepository由来Commandを同じ制約対象となるprocess groupとして起動・停止できるようにする。

## 対象

- [x] AI CLIとRepository由来Commandに共通のprocess group起動境界を適用する
- [x] 子processと孫processを同じ停止単位へ含める
- [x] TimeoutまたはCancel時にprocess group全体へ停止を指示する
- [x] 追跡できるdaemon化等の脱出を検出し、残存時に成功扱いしない
- [x] AWOP-05-01で不成立となった方式を利用しない

## 対象外

- Path／環境変数／Credential分離
- egress allowlist
- CPU／Memory／実行時間上限と起動前probe
- Git Finalizer、Provider Credential保存

## Write Scope

- `src/local-runner/process-group.ts`
- `tests/unit/awop-05-08-process-group.test.ts`
- `tests/integration/awop-05-08-process-group.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-08-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/main.ts`、既存のAWOP-05-01 Spike、C1〜C3のSource／Test、Package Script、Ticket statusは変更しない。既存のAWOP-05-01実装を再利用し、C0のprocess group境界だけを追加する。

## 受け入れ条件

- [x] AI CLIとRepository Command、その子processへ同じprocess group境界を適用する
- [x] TimeoutまたはCancel時にprocess group全体へ停止を指示できる
- [x] 追跡済みの孫processやdaemon化で停止境界を回避した場合に`SAFE_STOP`を返さない
- [x] Spikeで不成立となった方式を警告付きFallbackとして残さない

## 検証

- [x] Unit Test：process group起動Policy
- [x] 実macOS Integration Test：子／孫process、停止、追跡済みdaemon化

## 実装メモ

AWOP-05-01の採用方式をそのまま実装へ移し、新しいprocess isolation方式をこの子チケットで再選定しない。C1〜C3が追加制約を同じHostへ重ねる。

## PR #64 Review対応（2026-09-02）

本Ticketの`DONE`は、process groupとCoordinator／Runnerが追跡できるdescendantの停止・残存検査までを受入範囲とする。PID markerや同等の追跡情報を返さないdouble-fork／`setsid()`による未知の脱出を、現行実装が`SAFE_STOP`へ変換してはならない。この未確認経路のfail-closed補正は、既存完了履歴を拡張せず、受入レビュー追補Ticket [AWOP-05-08-C0-R1](./AWOP-05-08-C0-R1-uncooperative-descendant-fail-closed.md)で扱う。
