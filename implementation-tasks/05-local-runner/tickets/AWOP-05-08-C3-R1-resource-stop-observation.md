# AWOP-05-08-C3-R1: C0 descendant観測契約のC3接続

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（PR #64レビュー追補）
- 種別：受け入れレビュー追補
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-21、20.1共通安全確認
- 親チケット：AWOP-05-08
- 対象Ticket：AWOP-05-08-C3
- 依存：AWOP-05-08-C3、AWOP-05-08-C0-R1
- 実行Wave：W10（C3のResource／Probe契約とC0-R1の停止観測契約が揃った後）

## 目的

C0-R1で停止時のdescendant観測を必須化した結果、C3の固定Probeと実Task向けTimeout停止が、観測情報を渡さず常に`RELEASE_BLOCKER`へ収束する不整合を修正する。固定された制御対象のProbeだけは、生成するprocess構成を検証済みとした完全な観測を明示的に渡し、実Task向けAPIはI1が実際の観測／Containment Capabilityを渡せる契約を公開する。C0-R1のfail-closed条件は緩和しない。

## Write Scope

- `src/local-runner/resource-limits.ts`（C3のProbe／Timeout停止呼び出しと明示的な停止観測の接続）
- `tests/unit/awop-05-08-resource-limits-probe.test.ts`
- `tests/integration/awop-05-08-resource-limits-probe.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-08-C3-R1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/process-group.ts`、C0-R1の既存Test、C1／C2、`src/local-runner/main.ts`、`src/local-runner/task-execution.ts`、Credential Store／Keychain、Transport／Session、Schema／Migration、`package.json`、Ticket statusは変更しない。新しいOS隔離方式、privileged helper、Firewall／Network Extension、実外部接続、実Credential、署名／notarization／配布は対象外とする。

## 対象

- [x] 固定されたCPU／Memory／実行時間Probeのcleanupが、対象Fixtureに限定した完全なdescendant観測を明示的に渡す
- [x] 正常なmacOS制御が成立する場合、C3 Probeが`APPLIED`／`MEASURED`となりResource Gateを`ENABLED`にできる
- [x] 実Task向け`runResourceLimitedProcessGroup`または同等のTimeout経路が、停止観測を暗黙に補完せず、I1から明示的に受け取って停止へ転送する
- [x] 観測の省略／不完全な観測はC0-R1どおり`RELEASE_BLOCKER`となり、明示的に完全な観測を渡した正常系だけが`TIMED_OUT`／`SAFE_STOP`へ到達する
- [x] child／grandchildへのResource制限継承と、disabled Gateの起動拒否を維持する

## 対象外

- OS強制File／Credential隔離、Sandbox Host、Developer ID署名、notarization、配布Evidence
- C0のprocess group観測実装または停止契約そのものの再設計
- 実Runner起動経路への接続（AWOP-05-08-I1）
- 直接Socket／DNS境界、Credential lifecycle、Git Finalizer

## 受け入れ条件

- [x] 固定Probeの内部停止呼び出しだけが、固定Fixtureの構成に対する完全観測を明示的に使用し、任意の実Taskへ完全観測をハードコードしない
- [x] C3 macOS Integrationで、Resource Probeの3チェックが成立時に`APPLIED`／`MEASURED`となることを確認できる
- [x] C3 macOS Integrationで、Resource-limited processのTimeoutが`TIMED_OUT`、停止結果が`SAFE_STOP`となる
- [x] 実Task向け停止観測を省略／不完全にした場合は`RELEASE_BLOCKER`となり、C0-R1のfail-closedを維持する
- [x] 既存のResource policy継承、disabled Gate、probe判定、disabled理由のTestが成功する
- [x] C3のWrite Scope外へ変更を広げず、OS隔離未成立を理由にC3を有効化したと主張しない

## 検証

- [x] `tests/unit/awop-05-08-resource-limits-probe.test.ts`
- [x] 対応macOSで`tests/integration/awop-05-08-resource-limits-probe.test.ts`の5 Testを正常系／否定系として実行する（disabled分岐を通過しただけで正常系完了としない）
- [x] `NODENV_VERSION=24.14.0 nodenv exec npm run typecheck:runner`
- [x] 対象Lintと`git diff --check`

## 実装メモ

`descendantObservation`の省略値を`COMPLETE`へ変更してはならない。固定Probeの制御対象だけは、Probe自身が起動Commandと子process構成を固定していることを根拠に、限定した完全観測を明示する。実Taskの観測／Containment CapabilityはI1で接続する。C3の修正後も、I1またはOS境界Capabilityが未成立ならRunnerは起動前に安全停止する。

## Coordinator受入判定（2026-09-02）

- Attempt 1を収集し、`completed` Report、担当Summary、実差分を確認した。変更は本TicketのWrite Scope内で、C0／C1／C2／I1やOS境界の実装へ広がっていない。
- 固定Resource Probeのcleanupと実行時間Probeだけが、固定Fixtureに限定した完全なdescendant観測を明示する。`runResourceLimitedProcessGroup`は停止観測を暗黙に補完せず、明示されたstop optionsをC0へ転送する。
- 観測省略／不完全時の`RELEASE_BLOCKER`、完全観測時の`TIMED_OUT`／`SAFE_STOP`、Resource Probeの成立、child／grandchild継承、disabled GateをmacOS Integrationで確認した。
- Runner typecheck、Spikes typecheck、対象Lint、C3 Unit 5件、macOS Integration 5件、`git diff --check`が成功した。Repository全体回帰はIntegration Gate／PR CIへ委譲する。
- 上記により本Ticketを`DONE`へ更新する。実Runner経路への観測／Containment Capability接続はI1の依存として残す。`cf5adb6`としてPR #64のsource branchへPush済みだが、停止トランザクション中の再観測に関する新しいHigh指摘はC0-R2で扱う。
