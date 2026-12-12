# AWOP-05-08-C0-R2: 停止トランザクション中のdescendant再観測

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（PR #64レビュー追補）
- 種別：受け入れレビュー追補
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応ADR：[ADR 0003](../../../decisions/0003-local-runner-safety-boundary.md)
- 対応AC：AC-21、20.1共通安全確認
- 親チケット：AWOP-05-08
- 対象Ticket：AWOP-05-08-C0、AWOP-05-08-C3
- 依存：AWOP-05-08-C0-R1、AWOP-05-08-C3-R1
- 実行Wave：W10（C0-R1のfail-closed契約とC3の停止接続が揃った後）

## 目的

C0-R1で導入した`COMPLETE` descendant観測が停止前の静的Snapshotとして一度だけ読まれているため、SIGTERM処理中にCommandが`setsid()`／detachしたProcessを新規生成して親Groupを終了すると、そのProcessを見落として`SAFE_STOP`を返し得る。停止処理を一つのトランザクションとして扱い、停止中および停止後に再観測できない状態を成功扱いにしない。

## Write Scope

- `src/local-runner/process-group.ts`（停止中／停止後のdescendant再観測を含む明示的停止Capability契約）
- `tests/unit/awop-05-08-process-group.test.ts`
- `tests/integration/awop-05-08-process-group.test.ts`
- `src/local-runner/resource-limits.ts`（C3固定Probeと実Task停止APIの新しい観測契約への追随だけ）
- `tests/unit/awop-05-08-resource-limits-probe.test.ts`
- `tests/integration/awop-05-08-resource-limits-probe.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-08-C0-R2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/main.ts`、`src/local-runner/task-execution.ts`、C1／C2、Transport／Session、Credential Store／Keychain、Schema／Migration、`package.json`、Ticket statusは変更しない。新しいOS sandbox、Sandbox Host、privileged helper、Network Extension、未知Processを推測で一括killするSupervisor、署名／notarization／配布は対象外とする。OSまたはSupervisorのcontainment Capabilityが取得できない場合は、安全停止成功へ変換せず`RELEASE_BLOCKER`を維持する。

## 対象

- [x] 静的な`COMPLETE` PID配列だけを渡した停止要求を、停止処理の成功根拠にしない
- [x] 停止Capabilityまたは再観測Providerを明示的に受け取り、SIGTERM後、必要ならSIGKILL後に再観測する
- [x] 各再観測が完全で、Process Groupが消滅し、観測されたすべてのdescendantが停止した場合だけ`SAFE_STOP`を返す
- [x] 再観測の省略／不完全／例外、Group残存、観測後に判明したdescendant残存を`RELEASE_BLOCKER`へ倒す
- [x] 初期観測ではescaped childが0件でもSIGTERM handler中にPIDを自己申告せずdetachするfixtureを追加し、静的観測では`SAFE_STOP`にならないことを確認する
- [x] C3固定Probeだけが固定Fixtureに対する限定Capabilityを明示し、実Task APIはI1が実際の観測／Containment Capabilityを渡せる契約を維持する

## 対象外

- C0-R1の既存fail-closed方針を緩和すること
- 新しいOS強制File／Credential隔離、Sandbox Host、Developer ID署名、notarization、配布Evidence
- 実Runner起動経路への接続（AWOP-05-08-I1）
- egress／DNS、Resource policyそのもの、Credential lifecycle、Git Finalizer
- 取得不能なCapabilityを`COMPLETE`として補完すること

## 受け入れ条件

- [x] `stopProcessGroup`は停止前の静的`COMPLETE`観測だけで`SAFE_STOP`を返さず、停止トランザクション中の再観測または同等のcontainment Capabilityを要求する
- [x] SIGTERM handlerが親Groupの終了直前に、PIDを通知しないdetached childを生成するIntegration fixtureで、escaped childを成功扱いしない
- [x] SIGTERM後とSIGKILL後の各段階で、観測不能／不完全／例外／残存を`RELEASE_BLOCKER`へ分類し、未知Processを無差別に停止しない
- [x] 既知descendant、同一Groupのchild／grandchild、SIGTERM猶予、SIGKILL強制停止の既存挙動を維持する
- [x] C3の固定ProbeとTimeout経路が新しい停止観測契約を明示的に使用し、観測を省略した実TaskはC0-R1どおりfail-closedになる
- [x] C3 Resource Probeの成立、Timeoutの`TIMED_OUT`／`SAFE_STOP`、C3 child／grandchild継承、disabled Gateを維持する
- [x] C0／C3の対象Unit／Integration、Runner typecheck、対象Lint、`git diff --check`が成功する
- [x] Credential値、利用者データ、ローカル絶対PathをTest／Evidenceへ含めない

## 検証

- [x] `tests/unit/awop-05-08-process-group.test.ts`
- [x] 対応macOSで`tests/integration/awop-05-08-process-group.test.ts`を実行し、停止中detachの否定系が`SAFE_STOP`にならないことを確認する
- [x] `tests/unit/awop-05-08-resource-limits-probe.test.ts`
- [x] 対応macOSで`tests/integration/awop-05-08-resource-limits-probe.test.ts`を実行し、正常系とfail-closed系の両方を確認する
- [x] `NODENV_VERSION=24.14.0 nodenv exec npm run typecheck:runner`
- [x] 変更PathのLintと`git diff --check`

## 実装メモ

`COMPLETE`は停止前の一回限りのplain PID配列ではなく、停止トランザクション中に再観測できる明示Capabilityとして扱う。再観測の仕組みを実際に提供できない環境では、C0-R1およびADR 0003どおり安全停止成功を返さない。固定Probeへ渡すCapabilityは固定Fixtureに限定し、任意のRepository Commandや実Taskへ完全観測をハードコードしない。I1はこの契約へ実Taskの観測／Containment Capabilityを渡すが、Capability未成立時はRunnerを`DISABLED`に保つ。

## Coordinator受入判定（2026-09-02）

- Attempt 1を収集し、`completed` Report、担当Summary、実差分を確認した。変更は本TicketのWrite Scope内で、C1／C2／I1やOS隔離の実装へ広がっていない。
- `stopProcessGroup`は停止前の静的Observationだけでは`SAFE_STOP`を返さず、`after-sigterm`、必要な`after-sigkill`、停止済みGroupの`after-stop`で明示Provider／Capabilityを再観測する。観測の省略・不完全・例外、既知PID残存、Group残存はfail-closedとなる。
- SIGTERM中にPIDを自己申告せずdetachするfixture、静的Observation拒否、再観測段階順序、最終段階のdescendant残存、Provider例外を確認した。未知Processを推測で一括停止する実装は追加していない。
- C3固定ProbeとTimeout経路の契約追随、C3の正常／fail-closed経路を確認した。C0 Unit 10件、C0 macOS Integration 5件、C3 Unit 5件、C3 macOS Integration 5件、Runner／Spikes typecheck、変更PathのLint、`git diff --check`が成功した。Repository全体回帰はIntegration Gate／PR CIへ委譲する。
- 実Runnerの観測／Containment Capability接続はI1へ残し、Capability未成立時はRunnerを`DISABLED`／`RELEASE_BLOCKER`に保つ。上記により本Ticketを`DONE`へ更新する。
- 本Ticketの変更はまだPR #64のRemoteへPushしていない。Push後は最新Headに対するPR CIを再確認する。
