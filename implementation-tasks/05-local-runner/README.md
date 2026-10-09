# IP-05 Local Runner

- 要件：[05 Local Runner](../../requirements/05-local-runner.md)
- 実装計画：[IP-05 Local Runner](../../implementation-plan.md#ip-05-local-runner)
- 標準工数：156人日

## チケット

| ID | チケット | 工数 | 依存 |
| --- | --- | ---: | --- |
| AWOP-05-01 | [macOS安全境界Spike](./tickets/AWOP-05-01.md) | 16 | なし |
| ~~AWOP-05-02~~ | ~~[Runner CLIとPairing](./tickets/AWOP-05-02.md)~~ | 12 | IP-01、IP-02 |
| AWOP-05-03 | [KeychainとCredential lifecycle](./tickets/AWOP-05-03.md) | 10 | AWOP-05-02 |
| AWOP-05-04 | [LaunchAgentとRunner利用状態](./tickets/AWOP-05-04.md) | 8 | AWOP-05-03 |
| AWOP-05-05 | [Transport、Session、Heartbeat、実行枠](./tickets/AWOP-05-05.md) | 12 | AWOP-05-03、AWOP-05-04 |
| AWOP-05-06 | [Operation Journalと冪等受信](./tickets/AWOP-05-06.md) | 14 | AWOP-05-05 |
| AWOP-05-07 | [Repository BindingとWorktree](./tickets/AWOP-05-07.md) | 12 | AWOP-05-02、AWOP-02-02、AWOP-02-07-D0 |
| AWOP-05-08 | [process group、egress、資源制限](./tickets/AWOP-05-08.md) | 20 | AWOP-05-01、AWOP-05-07 |
| AWOP-05-09 | [Checkpoint、停止、再接続、照合](./tickets/AWOP-05-09.md) | 18 | AWOP-05-05、AWOP-05-06、AWOP-05-08 |
| AWOP-05-10 | [配布、署名、実macOS試験](./tickets/AWOP-05-10.md) | 8 | AWOP-05-03、AWOP-05-04、AWOP-05-09 |
| AWOP-05-11 | [一般Task用Production Runner Transport](./tickets/AWOP-05-11-production-task-transport.md) | 26 | AWOP-05-05、AWOP-05-06、AWOP-05-08-I1-R3／R5、AWOP-05-09、AWOP-07-12-R6、AWOP-09-01、AWOP-09-02 |
| **合計** |  | **156** |  |

## 着手状況（2026-09-12）

| Ticket | 状態 | Group Branch | Worker |
| --- | --- | --- | --- |
| AWOP-05-10 | DONE | `coordination/awop-05-10-fixture` | — |
| AWOP-05-10-C0 | DONE | `coordination/awop-05-10` | — |
| AWOP-05-10-C1 | DONE | `coordination/awop-05-10-fixture` | — |
| AWOP-05-10-F6 | DONE | `coordination/awop-05-10-fixture` | — |
| AWOP-05-10-F7 | DONE | `coordination/awop-05-10-fixture` | — |
| AWOP-05-10-F8 | DONE | `coordination/awop-05-10-fixture` | — |
| AWOP-05-10-F9 | DONE | `coordination/awop-05-10-fixture` | — |
| AWOP-05-10-F10 | DONE | `coordination/awop-05-10-fixture` | — |
| AWOP-05-10-F11 | DONE | `coordination/awop-05-10-fixture` | — |
| [AWOP-05-10-R2](./tickets/AWOP-05-10-R2-pr14-launch-agent-ci-gates.md) | DONE | `coordination/awop-05-10-fixture` | worker-1 |
| [AWOP-05-10-R3](./tickets/AWOP-05-10-R3-pr11-stop-ci-gates.md) | DONE | `coordination/awop-05-10-fixture` | worker-2 |
| [AWOP-05-10-R4](./tickets/AWOP-05-10-R4-pr14-current-main-ci-integration.md) | DONE | `coordination/awop-05-10-fixture` | worker-1 |
| [AWOP-05-10-R5](./tickets/AWOP-05-10-R5-pr14-bootstrap-outcome-reconciliation.md) | DONE | `coordination/awop-05-10-fixture` | worker-1 |

### AWOP-05-10-R6 Runnerダウンロード接続（2026-10-01）

[親R6](./tickets/AWOP-05-10-R6-runner-download.md)はDONE（2026-10-03の利用者完了確認）。Control Planeの配布情報接続[C0](./tickets/AWOP-05-10-R6-C0-distribution-metadata.md)、Webの運用配置手順[C1](./tickets/AWOP-05-10-R6-C1-web-download-assets.md)、C2〜C11も受入済み。旧ZIP配信・署名／公証・導入・Staging未確認の記録は当時の履歴であり、親R6の残作業として再掲しない。

[C2](./tickets/AWOP-05-10-R6-C2-download-response-serialization.md)はDONE。有効な相対ZIP URLをpersonal Settingsの応答検証が拒否する不具合を修正し、対象検証と実Metadataの応答変換を確認して通常ローカルControl Planeへ反映した。実画面は利用者が確認する。

### AWOP-05-11 一般Task Production Transport（2026-09-22）

| 子ID | チケット | Repository | 工数 | 依存 | 状態 |
| --- | --- | --- | ---: | --- | --- |
| AWOP-05-11-C0 | [一般Task HTTPS Pull Protocol](./tickets/AWOP-05-11-C0-task-transport-protocol.md) | `awop-protocol` | 3 | 既存Transport／Session／API契約 | DONE |
| AWOP-05-11-C1 | [Control Plane一般Task配送API](./tickets/AWOP-05-11-C1-control-plane-task-transport.md) | `awop-control-plane` | 5 | C0 | DONE |
| AWOP-05-11-C2 | [Runner Production Task Host](./tickets/AWOP-05-11-C2-runner-production-task-host.md) | `awop-runner` | 5 | C0。C1とは固定Protocol後に並行可能 | DONE |
| AWOP-05-11-C3 | [Control Plane Artifact本番起動配線](./tickets/AWOP-05-11-C3-control-plane-artifact-production-wiring.md) | `awop-control-plane` | 3 | C1、AWOP-09-08-C0 | DONE |
| AWOP-05-11-C3-R1 | [Artifact配線後のNext.js Production Build解決](./tickets/AWOP-05-11-C3-R1-next-production-build-resolution.md) | `awop-control-plane` | 1 | C3、C4固定Package導入済み | DONE |
| AWOP-05-11-C4 | [Control PlaneのProtocol C0固定依存](./tickets/AWOP-05-11-C4-control-plane-protocol-pin.md) | `awop-control-plane` | 1 | C0／C1／C3、C0 Remote到達 | DONE |
| AWOP-05-11-C5 | [RunnerのProtocol C0固定依存](./tickets/AWOP-05-11-C5-runner-protocol-pin.md) | `awop-runner` | 1 | C0／C2、C0 Remote到達 | DONE |
| AWOP-05-11-C6 | [実DB・HTTPS・Installed Runner統合Gate](./tickets/AWOP-05-11-C6-live-three-repository-gate.md) | `awop-control-plane` | 5 | C0〜C5、R10／R12の試験専用実VM接続 | DONE |
| AWOP-05-11-C6-R1 | [Next.js本番RouteのRuntime Owner共有](./tickets/AWOP-05-11-C6-R1-production-owner-route-bridge.md) | `awop-control-plane` | 2 | C1／C3／C3-R1／C4、C6の実Route失敗 | DONE |
| AWOP-05-11-C6-R2 | [配布RunnerのData Protection Keychain identity](./tickets/AWOP-05-11-C6-R2-runner-keychain-distribution-identity.md) | `awop-runner` | 3 | D1-R6／D3／F5／C5、C6の実Keychain失敗 | DONE |
| AWOP-05-11-C6-R3 | [配布Runnerのservice起動失敗修正](./tickets/AWOP-05-11-C6-R3-runner-installed-service-bootstrap.md) | `awop-runner` | 3 | C2／C5、C6-R2固定配布物、C6の起動失敗 | DONE |
| AWOP-05-11-C6-R4 | [Production Result RouteのHTTP 503切り分けと修正](./tickets/AWOP-05-11-C6-R4-production-result-route.md) | `awop-control-plane` | 2 | C1／C3／C4、R1とR3の固定Snapshot、C6のResult HTTP 503 | DONE |
| AWOP-05-11-C6-R5 | [Installed RunnerのTask／Remote Cancel Session競合修正](./tickets/AWOP-05-11-C6-R5-runner-shared-session-lifecycle.md) | `awop-runner` | 3 | C2／C5／C6-R3、C6 attempt-27の旧Session Result | DONE |
| AWOP-05-11-C6-R6 | [Installed RunnerのTask effect例外修正](./tickets/AWOP-05-11-C6-R6-runner-task-effect-exception.md) | `awop-runner` | 3 | C6 attempt-36でFixture原因と確定、Runner修正不要 | CANCELED |
| AWOP-05-11-C6-R7 | [macOS Task OS境界の実行可能性検証](./tickets/AWOP-05-11-C6-R7-macos-task-boundary-feasibility.md) | `awop-runner` | 5 | I1-R2／F9／C2／C5、C6 attempt-36 | DONE |
| AWOP-05-11-C6-R8 | [Task専用macOS VM境界の実行可能性検証](./tickets/AWOP-05-11-C6-R8-virtual-machine-boundary-feasibility.md) | `awop-runner` | 5 | C6-R7／C2／C5、C6 attempt-36 | DONE |
| AWOP-05-11-C6-R9 | [試験用VMのTask制御・結果境界](./tickets/AWOP-05-11-C6-R9-vm-guest-task-control.md) | `awop-runner` | 5 | C6-R8、C6のOS境界不足 | DONE |
| AWOP-05-11-C6-R10 | [VM Task境界のRunner接続](./tickets/AWOP-05-11-C6-R10-vm-production-boundary-bridge.md) | `awop-runner` | 5 | C6-R9の認証済みVM制御・結果 | DONE |
| AWOP-05-11-C6-R11 | [VM Task Resource実適用の実機Evidence](./tickets/AWOP-05-11-C6-R11-vm-resource-boundary-evidence.md) | `awop-runner` | 4 | C6-R9のResource未測定。一般受領解除のRelease Gate | DONE |
| AWOP-05-11-C6-R12 | [Installed Runnerの試験専用VM接続](./tickets/AWOP-05-11-C6-R12-installed-service-test-vm-bridge.md) | `awop-runner` | 2 | C6-R10の認証済みRunner接続、C6のinstalled service Gate | DONE |
| AWOP-05-11-C6-R13 | [Installed Runner Serviceの停止待ち循環修正](./tickets/AWOP-05-11-C6-R13-installed-service-graceful-stop.md) | `awop-runner` | 1 | C2／C5／R5／R12、C6のService停止失敗 | DONE |
| AWOP-05-11-PR1 | [Protocol の最新 main への統合](./tickets/AWOP-05-11-PR1-protocol-main-integration.md) | `awop-protocol` | 1 | C0、最新 main | DONE |
| AWOP-05-11-PR2 | [Control Plane の最新 main への統合](./tickets/AWOP-05-11-PR2-control-plane-main-integration.md) | `awop-control-plane` | 3 | C1／C3／C6、最新 main | DONE |
| AWOP-05-11-PR3 | [Runner の最新 main への統合](./tickets/AWOP-05-11-PR3-runner-main-integration.md) | `awop-runner` | 4 | C2／C5／C6、最新 main | DONE |

初期方式は既存Remote Cancelと同じHTTPS pullとし、WSS、custom server、新Queueを追加しない。親とC0〜C6、必要な修正Ticketは受入済み。C6の試験専用実DB／TLS／署名済みRunner Gateは成功した。R11は4 Resourceの実Guest適用と後片付けを確認してDONE。通常の製品Runnerは`DISABLED`、一般提供はRelease Blockerを維持する。AWOP-12-05の切断・再接続試験はそのTicketで確認する。最新 main へのPR統合はPR1から進める。

### AWOP-05-10-C1 前提整備

| 子ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-05-10-F1 | [C1用ローカルControl Server Fixture](./tickets/AWOP-05-10-F1-control-server-fixture.md) | 1 | C0、05-03、05-04、05-09、B-06 | DONE |
| AWOP-05-10-F2 | [C1用Credential／child境界Synthetic Fixture](./tickets/AWOP-05-10-F2-credential-boundary-fixture.md) | 1 | 05-03、05-08、C0、B-06 | DONE |
| AWOP-05-10-F3 | [固定Node.js 24 Runner配布物のローカル生成](./tickets/AWOP-05-10-F3-runner-release-artifact.md) | 1 | C0、B-06 | DONE |
| AWOP-05-10-F4 | [Runner正式配布物の署名・notarization（初回）](./tickets/AWOP-05-10-F4-runner-signing-notarization.md) | 標準工数外 | F3、F5、B-06、Release操作承認 | CANCELED |
| AWOP-05-10-F5 | [nested runner-host署名対象の配布Script修正](./tickets/AWOP-05-10-F5-runner-host-signing-fix.md) | 0.5 | C0、F3、F4検出結果、B-06 | DONE |
| AWOP-05-10-F4-R1 | [Runner正式配布物の署名・notarization再実行](./tickets/AWOP-05-10-F4-R1-runner-signing-notarization-retry.md) | 標準工数外 | F3、F5、B-06、Release操作承認 | DONE |
| AWOP-05-10-F6 | [C1隔離ローカルRuntime Adapter](./tickets/AWOP-05-10-F6-c1-isolated-runtime-adapter.md) | 1 | C0、F1〜F3、F4-R1、F5、B-06 | DONE |
| AWOP-05-10-F7 | [C1実時間Runner Lifecycle測定Harness](./tickets/AWOP-05-10-F7-c1-realtime-runner-lifecycle.md) | 2 | 05-05、05-08、05-09、F4-R1、F6 | DONE |
| AWOP-05-10-F8 | [C1実時間Control Plane OFFLINE測定Harness](./tickets/AWOP-05-10-F8-c1-realtime-control-offline.md) | 1 | 05-05、F1 | DONE |
| AWOP-05-10-F9 | [C1実macOS Credential境界Probe](./tickets/AWOP-05-10-F9-c1-macos-credential-boundary-probe.md) | 2 | 05-01-P2、05-08、C0、F2、F4-R1、B-06 | DONE |
| AWOP-05-10-F10 | [C1実macOS Installation Lifecycle Harness](./tickets/AWOP-05-10-F10-c1-macos-installation-lifecycle.md) | 2 | 05-04、05-08、F3、F4-R1、F6、B-06 | DONE |
| AWOP-05-10-F11 | [C0 Standalone Runner統合補完](./tickets/AWOP-05-10-F11-c0-standalone-runner-integration.md) | 1 | C0、F3、F5、F10 | DONE |

F1／F2／F3／F5／F4-R1／F6〜F10は親の標準工数外の前提整備であり、C1の実macOS Evidenceを代替しない。F4の初回試行はApple検証結果を保持してF4-R1へ置換し、現行の再生成・永続保持済みRunner ZIP SHA-256は`574d8ce94d3590155aedc4557574c40cba5500fa80378573f84c6d79d8489bfe`とする。F6は署名済みRunner配布物の既存entrypointを外部接続なしで駆動し、Path非含有、cleanup、残存process／socket 0を確認してDONE。F7／F8は単一の承認済みmacOS環境でRunnerとControl Planeの実時間境界を分担して測定し、F9は無害sentinelだけを使う署名可能なApp Sandbox Probeで実OS Credential境界、F10は固定ラベルと専用一時領域だけでUser scope install／実LaunchAgent／rollback／uninstall境界を測った。C1はこれらのEvidenceを集約してDONE。Backup復元はAWOP-10-04へ戻し、複数ユーザーE2EはB-08決定期限であって測定自体の必須条件にしない。F11は物理Repository分離後に未統合となったC0配布契約と正式入口文書だけを現行Runnerへ補完する。F4-R1のApple notarization送信は今回の利用者承認範囲に限定し、F5〜F11は追加の外部送信を行わない。

### AWOP-05-09 PR #86レビュー追補（2026-09-06）

C0〜C3の実差分、Acceptance Criteria、局所Validation、専用Group BranchのRepository-wide `npm run check`成功は受入履歴として維持する。PR #86レビューで見つかった実Ingressの再接続Gate、Remote未確認のfail-closed、旧Execution終端Journal履歴の選別は、[AWOP-05-09-R1](./tickets/AWOP-05-09-R1-pr86-reconnect-ingress-and-observation.md)で受入済みである。追加レビューの通常再接続`WAITING`／照合開始前の`setAvailability("AVAILABLE")`迂回は、[AWOP-05-09-R2](./tickets/AWOP-05-09-R2-pr86-availability-waiting-fence.md)の差分・AC・局所Validationを確認して`DONE`とした。R2後Head `18418ce`のPR CI 4ジョブもすべて成功したため、親AWOP-05-09を`DONE`へ戻した。

### AWOP-05-01 分割済み子チケット

AWOP-05-01の16人日は、着手前に次の5子チケットへ分割する。P1〜P4はAWOP-13-04の引継ぎを使って並行検証でき、P5は4領域の結果を受けて最後に実施する。子チケットの合計は親の16人日を超えない。

| 子ID | チケット | 工数 | 依存 |
| --- | --- | ---: | --- |
| AWOP-05-01-P1 | [process group停止と子process制御](./tickets/AWOP-05-01-process-control.md) | 3 | AWOP-13-04 |
| AWOP-05-01-P2 | [File隔離とCredential境界](./tickets/AWOP-05-01-file-isolation.md) | 4 | AWOP-13-04 |
| AWOP-05-01-P3 | [egress制御と宛先分離](./tickets/AWOP-05-01-egress-control.md) | 4 | AWOP-13-04 |
| AWOP-05-01-P4 | [Resource制限と環境変数allowlist](./tickets/AWOP-05-01-resource-and-environment-limits.md) | 3 | AWOP-13-04 |
| AWOP-05-01-P5 | [ADRとRunner安全境界の判定](./tickets/AWOP-05-01-adr-and-verdict.md) | 2 | P1〜P4 |

### 受入Evidence支援

P2本体の工数と安全境界の判定を変更せず、OS Credential境界の解除条件を調査する支援Taskを別管理する。

| ID | チケット | 工数 | 対象Ticket |
| --- | --- | ---: | --- |
| AWOP-05-01-P2-E1 | [OS Credential境界の検証環境調査](./tickets/AWOP-05-01-P2-E1-credential-boundary-environment-research.md) | 0.5 | AWOP-05-01-P2 |
| AWOP-05-01-P2-E2 | [Node.js 24系でのsandbox再検証](./tickets/AWOP-05-01-P2-E2-supported-runtime-sandbox-recheck.md) | 0.5 | AWOP-05-01-P2 |
| AWOP-05-01-P2-E3 | [一時App Sandbox Hostの実行可能性検証](./tickets/AWOP-05-01-P2-E3-temporary-sandbox-host-feasibility.md) | 1 | AWOP-05-01-P2 |
| AWOP-05-01-R1 | [P1／P3対応runtimeと許可先接続の再検証](./tickets/AWOP-05-01-R1-supported-runtime-evidence.md) | 1 | AWOP-05-01-P1、P3 |

### AWOP-05-02 分割済み子チケット

AWOP-05-02の12人日は、Pairing、CLI、Binding／契約統合の3子チケットへ分割する。PRレビュー追補R1／R2は標準工数に含めない。AWOP-02-03-D0とC0は共有Schemaを変更するため、D0受入後にC0を開始する。

| 子ID | チケット | 工数 | 依存 |
| --- | --- | ---: | --- |
| ~~AWOP-05-02-C0~~ | ~~[Pairing Recordと一回限り交換](./tickets/AWOP-05-02-C0-pairing-exchange.md)~~ | 4 | AWOP-02-03-D0、AWOP-05-01-P5、IP-01 |
| ~~AWOP-05-02-C1~~ | ~~[Runner CLIと安全なCommand Surface](./tickets/AWOP-05-02-C1-runner-cli.md)~~ | 4 | C0 |
| ~~AWOP-05-02-C2~~ | ~~[Runner Bindingと契約統合Gate](./tickets/AWOP-05-02-C2-registration-binding.md)~~ | 4 | C0、C1 |
| ~~AWOP-05-02-R1~~ | ~~[最新main Import Alias統合](./tickets/AWOP-05-02-R1-main-import-alias-integration.md)~~ | 1 | C0〜C2、AWOP-10-16 |
| ~~AWOP-05-02-R2~~ | ~~[PR #40 Pairing登録の原子性修正](./tickets/AWOP-05-02-R2-pr40-atomic-registration.md)~~ | 3 | C0〜C2、R1、ADR 0007 |

### AWOP-05-03 分割済み子チケット

AWOP-05-03の標準10人日は、Keychain契約、保存Adapter、Credential lifecycle、承認済み実macOS Evidenceの4子チケットへ分割する。D1-R1〜R3、D1-R6、D2-R1〜R6、D3-R1およびD3-R2はPRレビュー、CI、契約／実行基盤追補の別枠であり、標準10人日へ二重計上しない。

| 子ID | チケット | 工数 | 依存 |
| --- | --- | ---: | --- |
| AWOP-05-03-D0 | [Keychain itemとCredential契約](./tickets/AWOP-05-03-D0-keychain-item-contract.md) | 2 | AWOP-05-02-C2、AWOP-05-01-P5、設計Gate |
| AWOP-05-03-D1 | [Keychain Credential Store](./tickets/AWOP-05-03-D1-keychain-store.md) | 2 | D0 |
| AWOP-05-03-D1-R1 | [Login Keychain境界のCLI反映](./tickets/AWOP-05-03-D1-R1-keychain-policy-boundary.md) | 1 | D1受入レビュー追補 |
| AWOP-05-03-D1-R2 | [Credential入力境界の実CLI整合](./tickets/AWOP-05-03-D1-R2-security-cli-credential-input.md) | 1 | D1-R1、Native Keychain API／bridge方式の承認 |
| AWOP-05-03-D1-R3 | [Native bridge CI TypeScript整合](./tickets/AWOP-05-03-D1-R3-ci-typecheck-follow-up.md) | 0.5 | D1-R2、PR CI失敗 |
| AWOP-05-03-D1-R6 | [Data Protection Keychain adapter](./tickets/AWOP-05-03-D1-R6-data-protection-keychain.md) | 4 | D0／D1、D1-R1〜R3、Data Protection方式の明示承認 |
| AWOP-05-03-D2 | [Credential lifecycleと再認証](./tickets/AWOP-05-03-D2-credential-lifecycle.md) | 3 | D1、AWOP-05-05／10-04／10-05契約 |
| AWOP-05-03-D2-R1 | [Credential rotationの再起動回復](./tickets/AWOP-05-03-D2-R1-credential-rotation-recovery.md) | 1 | D2、C0境界契約 |
| AWOP-05-03-D2-R2 | [再認証時の未完了Credential rotation迂回防止](./tickets/AWOP-05-03-D2-R2-reauthentication-rotation-guard.md) | 1 | D2-R1、C0境界契約追記 |
| AWOP-05-03-D2-R3 | [Credential rotationのprepare段階とterminal recovery](./tickets/AWOP-05-03-D2-R3-rotation-terminal-recovery.md) | 5 | D2-R1／R2、C0 phase／terminal契約 |
| AWOP-05-03-D2-R4 | [Credential Authorityの非同期Port境界](./tickets/AWOP-05-03-D2-R4-async-authority-port.md) | 2 | D2-R3、C0 async契約 |
| AWOP-05-03-D2-R5 | [rotation ACK境界と再認証状態の回復](./tickets/AWOP-05-03-D2-R5-rotation-ack-recovery.md) | 4 | D2-R4、C0 rotation ACK追補契約 |
| AWOP-05-03-D2-R6 | [async lifecycleの排他とAuthority liveness境界](./tickets/AWOP-05-03-D2-R6-async-concurrency-liveness.md) | 4 | D2-R5、C0 async timeout契約 |
| AWOP-05-03-D3 | [実macOS Keychain Evidence](./tickets/AWOP-05-03-D3-real-macos-evidence.md) | 3 | D0〜D2、D2-R1〜R6、D1-R6、B-06、承認済み実機環境 |
| AWOP-05-03-D3-R1 | [macOS Host-side実行経路](./tickets/AWOP-05-03-D3-R1-macos-host-side-execution.md) | 3 | D3実行停止Gate、固定Worker Host-side Protocol契約 |
| AWOP-05-03-D3-R2 | [macOS Profileのapplication identity key整合](./tickets/AWOP-05-03-D3-R2-macos-profile-identity-key.md) | 1 | D3-R1、B-06、実macOS Profile形式 |

### AWOP-05-07-C0 局所分割子チケット

Repository BindingのServer永続化境界とLocal Git identity境界を分け、先にServer側契約を固定する。C0の4人日は次の2子チケットに含まれ、親Scopeは増やさない。

| 子ID | チケット | 工数 | 依存 |
| --- | --- | ---: | --- |
| AWOP-05-07-C0-S0 | [Repository Runner Binding永続化・Read契約](./tickets/AWOP-05-07-C0-S0-repository-runner-binding-store.md) | 2 | AWOP-05-02、AWOP-02-02、AWOP-02-07-D0 |
| AWOP-05-07-C0-S1 | [Local Repository Identity・相対Path境界](./tickets/AWOP-05-07-C0-S1-local-repository-identity.md) | 2 | S0 |

## 推奨順

1. AWOP-05-01-P1〜P4で、対応macOS上の停止、ファイル隔離、通信制御、Resource制限が成立するか確認し、AWOP-05-01-P5で採用方式と安全停止条件を固定する。
2. AWOP-05-02の登録経路を受入・統合後、AWOP-05-03をD0→D1→D2→D3で進め、AWOP-05-07とはScopeが重ならない範囲で並行する。
3. AWOP-05-04とAWOP-05-05を実装し、Runnerの起動とControl Server通信を通す。
4. AWOP-05-06とAWOP-05-08を閉じてから、AWOP-05-09の切断復旧へ進む。
5. B-06を確定し、AWOP-05-10で配布物と実機試験を閉じる。

AWOP-05-01で必要な実行制限を確認できなかったmacOS環境では、Implementation TaskとRepository由来Commandを受領不可にする。制限を未検証のまま警告表示だけで通さない。

### AWOP-05-08 実Runner経路統合Follow-up

個別Policyを実Task起動へ接続する統合範囲は、C0〜C3のWrite Scope（`main.ts`を含まない）と重ならない後続Ticketへ分離する。標準20人日へ二重計上せず、依存契約が揃うまで開始しない。

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-05-08-I1 | [Runner Task境界の実経路統合](./tickets/AWOP-05-08-I1-runner-boundary-composition.md) | 4 | AWOP-05-04、AWOP-05-05、AWOP-05-06、AWOP-05-08-C0〜C3、AWOP-05-08-C0-R2、AWOP-05-08-C3-R1 | DONE |
| AWOP-05-08-I1-R1 | [Runner Owner Policy境界](./tickets/AWOP-05-08-I1-R1-owner-policy-boundary.md) | 4 | C1、C2 | DONE |
| AWOP-05-08-I1-R2 | [OS境界所有Process Start](./tickets/AWOP-05-08-I1-R2-os-owned-process-start.md) | 4 | I1-R1 | DONE |
| AWOP-05-08-I1-R3 | [Authenticated Task Ingress統合](./tickets/AWOP-05-08-I1-R3-authenticated-task-ingress.md) | 5 | I1-R2、AWOP-05-05、AWOP-05-06 | DONE |
| AWOP-05-08-I1-R4 | [Production Runner Entry Point配線](./tickets/AWOP-05-08-I1-R4-production-entrypoint-wiring.md) | 4 | I1-R3、AWOP-05-04、AWOP-05-05、AWOP-05-07 | CANCELED（現行W10 Scope外） |
| AWOP-05-08-I1-R5 | [Durable Operation Journal Ingress接続](./tickets/AWOP-05-08-I1-R5-durable-operation-journal-ingress.md) | 4 | I1-R3、AWOP-05-06-C0〜C3 | DONE |

### AWOP-05-08 PR #64レビュー追補

| ID | チケット | 工数 | 対象Ticket | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-05-08-C0-R1 | [未追跡descendant脱出のfail-closed](./tickets/AWOP-05-08-C0-R1-uncooperative-descendant-fail-closed.md) | 2 | AWOP-05-08-C0 | DONE |
| AWOP-05-08-C2-R1 | [DNS解決結果の検証・接続先固定](./tickets/AWOP-05-08-C2-R1-dns-resolution-pinning.md) | 2 | AWOP-05-08-C2 | DONE |
| AWOP-05-08-C3-R1 | [C0 descendant観測契約のC3接続](./tickets/AWOP-05-08-C3-R1-resource-stop-observation.md) | 2 | AWOP-05-08-C3、AWOP-05-08-C0-R1 | DONE |
| AWOP-05-08-C0-R2 | [停止トランザクション中のdescendant再観測](./tickets/AWOP-05-08-C0-R2-stop-observation-transaction.md) | 3 | AWOP-05-08-C0-R1、AWOP-05-08-C3-R1 | DONE |

C1のOS強制File／Credential境界はAWOP-05-10-C1とI1のProduction Gateで扱い、Developer ID署名・notarization・外部Stagingを通常の開発着手条件にはしない。

## 領域外

- Secret検査、隔離、伏字と関連画面はIP-09で扱う。IP-05はSecret Scanner用の実行枠とLocal Queueまでを担当する。
- Supervisor、Explore、Implementation、Verifier、Evaluator、Finalizerの役割実装はIP-04で扱う。
- Runner状態や解除手順の画面ComponentはIP-09で扱う。
- 複数領域をまたぐ障害注入と公開判定用E2EはIP-12で扱う。

### Runner起動・登録の配布追補

以下は各Versionの当時の履歴。親R6の現在状態はDONE（2026-10-03の利用者完了確認）であり、過去の「未完了」「IN_PROGRESS」「親Gateとして残す」を現在の残作業にしない。

[C3](./tickets/AWOP-05-10-R6-C3-current-runner-installation.md)はDONE。Source、Native Build、対象4テスト、unsigned配布実体のstatus成功を確認。正式署名・公開・実登録は親Gateとして残す。旧配布0.1.0のCLI未接続を確認したため、最新Snapshotから0.1.1とclean install・状態確認の入口を準備する。接続先は利用者指定のStaging。

[C4](./tickets/AWOP-05-10-R6-C4-runner-loading-display.md)はDONE。Runner状態の読込中も導入案内と対応OSを表示し、未取得のDownloadだけを無効にする。型検査・対象14件の検証成功を確認し、表示順序を保持して通常Webへ反映した。

[C5](./tickets/AWOP-05-10-R6-C5-provisioning-profile-reader.md)はDONE。実Provisioning Profileのdate／data型を含むplist読取を修正する。署名・Apple公証・ローカル配布更新は承認済み。

[C6](./tickets/AWOP-05-10-R6-C6-empty-signature-entitlements.md)・[C7](./tickets/AWOP-05-10-R6-C7-vm-host-signing.md)はDONE。0.1.1のApple公証と外部配布検証は成功したが、同梱installの旧検証Scriptにより実install失敗。修正を含む0.1.2の[C8](./tickets/AWOP-05-10-R6-C8-installable-distribution.md)はDONE。親のStagingペアリングは未完了。

C5〜C9 DONE。0.1.3の公証・実ユーザー領域install・LaunchAgent登録に成功。statusはunregistered、親はStagingペアリング前のIN_PROGRESS。ローカル配布ZIP／Metadataは0.1.3へ更新済み。配布情報反映にはControl Plane dev再起動が必要。

[C10](./tickets/AWOP-05-10-R6-C10-runner-name-and-icon.md)はDONE。アイコン付き0.1.4の署名・公証・Mac更新成功。[C11](./tickets/AWOP-05-10-R6-C11-runner-background-app-attribution.md)はDONE。このMacではApp内実行パスへ関連付け直し、BTMのName AWOP RunnerとAppへのParent Identifierを確認。配布のinstall/updateへ修正を反映する。

C11はDONE。0.1.5へ実updateし、BTMの表示名AWOP Runnerを確認した。

### Appからの初回導入・登録

[AWOP-05-10-R7](./tickets/AWOP-05-10-R7-app-first-launch-onboarding.md) DONE。C0 Runner App、C1本人向けCode API、C2 Web登録画面へ分割。手入力installを必須にした導線を訂正し、既存Runtimeと認証境界を保持する。

- [AWOP-05-10-R7-C3: DMG配布](tickets/AWOP-05-10-R7-C3-dmg-distribution.md) — DONE。AppとApplicationsリンクを含むDMGを実生成・検証済み。

- [AWOP-05-10-R7-C4: Control Plane DMG metadata](tickets/AWOP-05-10-R7-C4-control-plane-dmg-metadata.md) — DONE
- [AWOP-05-10-R7-C5: Web DMG download](tickets/AWOP-05-10-R7-C5-web-dmg-download-validation.md) — DONE

- [AWOP-05-10-R7-C6: 署名済みAppの登録・Session統合受入](tickets/AWOP-05-10-R7-C6-signed-onboarding-acceptance.md) — DONE。専用DBとローカルTLSで親の登録・接続Gateを確認する。

- [AWOP-05-10-R7-C7: コピーしたAppの内部install修正](tickets/AWOP-05-10-R7-C7-copied-app-launcher-link.md) — DONE。相対リンク修正と0.1.7署名・公証、実配布物の検査と引渡しを受入。C6で登録・接続を継続する。

### AWOP-05-10-R7 最終受入（2026-10-02）

親とC0〜C9はすべてDONE。署名・公証済み0.1.7 Appの実導入・Code登録・Session接続・本人Runner readが2/2成功、試験Schema/LaunchAgent/一時fixtureの残存なしを確認。C8のCode発行修正はUnit 2件、C9の最新main統合は関連Unit 41件と型検査が成功。Staging配置は未実施。

- [C8: Code発行APIのRepository receiver維持](tickets/AWOP-05-10-R7-C8-pairing-method-receiver.md) — DONE
- [C9: 最新mainのCLIとApp初回設定の競合解消](tickets/AWOP-05-10-R7-C9-latest-cli-integration.md) — DONE

## Runner導入チュートリアル（2026-10-02）

[AWOP-05-10-R8](tickets/AWOP-05-10-R8-runner-installation-tutorial.md)はDONE。名前メニューから導入手順ページへ案内し、DMG取得・アプリ配置・登録・接続確認の4手順を表示する。対象Lint・型検査・既存Test 15件・Build・ローカルHTTP 200を確認。Staging反映は未実施。

## Runnerメニュー整理（2026-10-02）

[AWOP-05-10-R9](tickets/AWOP-05-10-R9-runner-menu-status-and-guide.md)はDONE。名前メニューは本人Runnerのステータスと導入手順Linkだけとし、ダウンロード・登録コード発行・登録後更新を導入ページへ移した。対象Lint・型検査・関連Test 24件・Build・ローカルHTTP 200を確認。Staging反映は未実施。

## 導入手順と操作の対応（2026-10-02）

[AWOP-05-10-R10](tickets/AWOP-05-10-R10-tutorial-step-actions.md)はDONE。手順1のダウンロード、手順3の登録発行、手順4の接続確認を各番号のカード内へ配置した。対象Lint・型検査・導入Test 4件・Build・ローカルHTTP 200と実HTMLの操作配置を確認。Staging反映は未実施。

## Runner導入手順の文言整理（2026-10-02）

[AWOP-05-10-R11](tickets/AWOP-05-10-R11-runner-setup-essential-copy.md)はDONE。4つの操作を維持し、技術的な補足と末尾の重複説明を削除した。対応環境と登録期限を操作欄へ集約。型検査・対象Lint・既存Test 4件・実HTTP 200／HTML確認・diff check成功。2列の配置は維持。画面キャプチャ・Commit・PR・Staging反映は未実施。

[AWOP-05-10-R12](tickets/AWOP-05-10-R12-beginner-runner-setup.md)はDONE。初めて使う人向けに4手順を縦1列へ変更し、インストール・入力欄・接続確認を具体的な日本語で案内する。R11の受入差分を保持してWorkerへ割当済み。

[AWOP-05-10-R13](tickets/AWOP-05-10-R13-hide-distribution-internals.md)はDONE。DMGの内部Fileを通常のFinder表示で隠し、アプリでWebからの接続先取得を案内する。

[AWOP-05-10-R14](tickets/AWOP-05-10-R14-copy-runner-connection-values.md)はDONE。冒頭の不要な説明を削除し、接続先と登録コードをWebから明示操作でコピーできるようにする。

[AWOP-05-10-R15](tickets/AWOP-05-10-R15-regenerate-runner-018.md)はDONE。0.1.8の署名・Apple公証・DMG検証とローカル配信／checksum照合が成功。旧配布File 10件を削除し、新版DMGとsidecarだけを配布領域へ残した。Staging／本番配置・ユーザーの実Runner更新は未実施。

[AWOP-05-10-R16](tickets/AWOP-05-10-R16-clear-connection-instructions.md)はDONE。接続説明を操作場所が分かる4つの短い小手順へ整理した。Workerとローカル統合後の型検査・対象Test 7件・HTTP表示・diff check成功。別作業の差分を保持し、Commit／PRは未実施。

## ローカルHTTPSでのRunner登録（2026-10-03）

[AWOP-05-10-R17](tickets/AWOP-05-10-R17-local-https-startup.md)はDONE。HTTPS設定・実起動・Health 200・局所17Testに加え、利用者によるOAuth設定変更後のGitHubログインと実登録コード発行201を確認した。画面のHTTPS接続先と0.1.9 Download Linkも確認済み。

[AWOP-05-10-R18](tickets/AWOP-05-10-R18-runner-system-certificate-trust.md)はDONE。Native起動のsystem CA使用、実Macと固定Nodeの信頼、局所検証を確認し、通常Runnerへ増分を反映した。0.1.9配布物の生成・署名・公証は後続で扱う。

[AWOP-05-10-R19](tickets/AWOP-05-10-R19-regenerate-runner-019.md)はDONE。0.1.9の署名・Apple公証・DMG検証・HTTPS実取得とchecksum一致を確認し、ローカル配布を切替えた。旧公開用0.1.8の2Fileを削除し、旧受入原本は保持した。

[AWOP-05-10-R20](tickets/AWOP-05-10-R20-runner-native-paste.md)はDONE。署名・公証済み0.1.10へ更新し、実Appの両入力でCmd+VとSecure伏字、HTTPS配布のchecksum一致を確認した。

[AWOP-05-10-R21](tickets/AWOP-05-10-R21-runner-setup-connection-result.md)はDONE。更新ボタン横に各Runnerの接続結果を表示し、別画面へ移動する案内を削除した。通常Webの型検査・局所10Testと実画面の状態表示を確認。最終文言と狭い画面の目視はブラウザ操作timeoutのため未実施。

[AWOP-05-10-R22](tickets/AWOP-05-10-R22-runner-setup-global-connection.md)はDONE。Project bindingを判定から外し、オンラインRunnerを接続成功と表示する。局所10Test・型検査・Lint成功、通常Webへ増分反映済み。GUI再確認は未実施。

[AWOP-05-10-R23](tickets/AWOP-05-10-R23-runner-finish-button.md)はDONE。連携完了後の終了ボタンと常駐継続を検証し、署名・公証済み0.1.11へローカル更新済み。

[AWOP-05-10-R24](tickets/AWOP-05-10-R24-runner-uninstall-ui.md)はDONE。Runnerアプリに確認付きのアンインストールを追加し、署名・公証済み0.1.12へ更新。削除動作は使い捨て環境、確認・取消は実機で検証済み。

[AWOP-05-10-R25](tickets/AWOP-05-10-R25-uninstall-applications-copy.md)はDONE。Applicationsのアプリも同じアンインストール操作で取り除く。

[AWOP-05-10-R26](tickets/AWOP-05-10-R26-runner-registration-removal-api.md)はDONE。Server側の登録削除と認証失効。
[AWOP-05-10-R27](tickets/AWOP-05-10-R27-runner-registration-removal-ui.md)はDONE。名前メニューのRunner登録削除。
[AWOP-05-10-R28](tickets/AWOP-05-10-R28-runner-japanese-errors.md)はDONE。Runnerアプリの日本語エラー案内。

[AWOP-05-10-R29](tickets/AWOP-05-10-R29-worker-host-error-notification.md)はDONE。Host開始失敗とCoordinator通知の復旧。

## RunnerのローカルRepository設定入口（2026-10-03）

[AWOP-05-10-R30](tickets/AWOP-05-10-R30-runner-repository-setup-api.md)はDONE。本人所有RunnerからのProject・Repository候補と実行許可API。

[AWOP-05-10-R31](tickets/AWOP-05-10-R31-runner-repository-setup-entry.md)はDONE。RunnerアプリでProject・Repository・ローカルフォルダを選び、実行を明示的に許可する入口。R30固定ContractでMock先行し、実結合はR30受入後。

[AWOP-05-10-R32](tickets/AWOP-05-10-R32-runner-repository-setup-release.md)はDONE。Repository設定入口を含むRunner 0.1.15のローカル配布。

[AWOP-05-10-R33](tickets/AWOP-05-10-R33-runner-start-transition.md)はDONE。Runner終了処理中の再起動と起動ボタンの早期再有効化を防ぐ。

[AWOP-05-10-R34](tickets/AWOP-05-10-R34-runner-start-transition-release.md)はDONE。起動操作の修正を含むRunner 0.1.16のローカル配布。

## 初回実行許可と手動一時停止（2026-10-03）

[AWOP-05-10-R35](tickets/AWOP-05-10-R35-runner-receipt-intent-api.md)はDONE。受領意思と設定完了の永続化、Ownerの停止／再開とDeviceの接続照合API。attempt-07 completed回収、実差分・四AC・型検査・局所Unit・実DB必須九件の成功を確認して受入。通常Checkout統合とRunner／Web実結合・新版配布は後続Gate。

[AWOP-05-10-R36](tickets/AWOP-05-10-R36-runner-automatic-readiness.md)はDONE。初回実行許可の保存後、実Production LoopとHTTPS APIで自動利用可能化を確認。手動停止の維持・再試行・安全Gate拒否を含む四ACを受入済み。

[AWOP-05-10-R37](tickets/AWOP-05-10-R37-runner-pause-resume-ui.md)はDONE。名前メニューのRunner一覧から一時停止／再開。attempt-04のfocus保持修正を回収し、実API結合とNative Enter／Space・更新・削除確認のfocusを確認して受入。

[AWOP-05-10-R38](tickets/AWOP-05-10-R38-runner-automatic-readiness-release.md)はDONE。実結合・Native操作と0.1.17生成を確認し、Apple署名・公証・staple・Gatekeeper・DMG検証・HTTPS checksum一致を終えて受入。通常Checkoutとローカル配布metadataを更新済み。開発DBのmake db-migrate、make dev再起動、利用者の新版導入は未実施。

[AWOP-05-10-R39](tickets/AWOP-05-10-R39-readiness-migration-regression.md)はDONE。非引用SQLも解析する最小修正でforward Migrationと現Schemaの厳密比較を維持し、必須二件・型検査・Lintを確認して受入。

[AWOP-05-10-R40](tickets/AWOP-05-10-R40-repository-setup-error-quality.md)はDONE。PR #131のRepository設定Error classを既存方式へ置き換え、挙動を保った品質Gate修正を行う。

[AWOP-05-10-R41](tickets/AWOP-05-10-R41-agent-ci-build-entrypoint.md)はDONE。仕様PR #242のAgent Tooling CIを現Build出力に合わせ、bootstrap検証を保持する。

## アンインストール時の自動登録解除（2026-10-04）

- [AWOP-05-10-R42](tickets/AWOP-05-10-R42-runner-self-revocation-api.md)：DONE。固定Contractで並行実装し、実DBと実API結合を必須受入Gateとする。
- [AWOP-05-10-R43](tickets/AWOP-05-10-R43-uninstall-self-revocation.md)：DONE。固定Contractで並行実装し、実DBと実API結合を必須受入Gateとする。

- [AWOP-05-10-R44](tickets/AWOP-05-10-R44-uninstall-api-integration.md)：DONE。実Runner／Route／専用DBによる削除・失敗・再試行の結合受入を行う。

## 残るローカル差分のPR統合（2026-10-04）

- [AWOP-05-10-R45](tickets/AWOP-05-10-R45-control-plane-local-delta-integration.md)：DONE。Control Planeの未反映差分を既存PRへ統合。
- [AWOP-05-10-R46](tickets/AWOP-05-10-R46-runner-local-delta-integration.md)：DONE。RunnerのAI設定とCUIを既存PRへ統合。
- [AWOP-05-10-R47](tickets/AWOP-05-10-R47-web-local-delta-integration.md)：DONE。Webの未反映画面差分を既存PRへ統合。

- [AWOP-05-10-R48](tickets/AWOP-05-10-R48-local-delta-contract-audit.md)：DONE。全差分の照合とRepository間契約レビュー。

- [AWOP-05-10-R49](tickets/AWOP-05-10-R49-runner-help-final-delta.md)：DONE。Runner CLI最終差分の統合。

- [AWOP-05-10-R50](tickets/AWOP-05-10-R50-web-navigation-ci.md)：DONE。読込後のProject構成ナビゲーションをCIで検証。

- [AWOP-05-10-R51](tickets/AWOP-05-10-R51-runner-snapshot-fixture-ci.md)：DONE。Snapshot Testを使い捨てGit Fixtureへ分離。

- [AWOP-05-10-R52](tickets/AWOP-05-10-R52-runner-cross-repository-gate.md)：DONE。Control Plane連携検証を通常Runner CIから分離。

- [AWOP-05-10-R53](tickets/AWOP-05-10-R53-control-plane-claim-test-build.md)：DONE。連携検証用のClaim RouteをTest Buildへ追加。
- [AWOP-05-10-R54-AUTH](tickets/AWOP-05-10-R54-AUTH-runner-authentication-module-boundary.md)：DONE。認証インスタンス側でPrincipalを確認し、モジュール境界回帰・専用DB・実Runnerの継続200を確認。
- [AWOP-05-10-R55-CHAT](tickets/AWOP-05-10-R55-CHAT-web-chat-runner-delivery.md)：DONE。DB配信・claim・返信履歴を検証し、通常Control Planeへ反映済み。
- [AWOP-05-10-R56-CHAT](tickets/AWOP-05-10-R56-CHAT-runner-chat-processing-unavailable.md)：DONE。会話用WorkspaceとCodex read-only起動、複数Repository・認可・停止・冪等性を含む48件成功。
- [AWOP-05-10-R57](tickets/AWOP-05-10-R57-runner-chat-fix-release.md)：DONE。0.1.26署名・公証・ローカル配布・Mac更新と会話claim HTTP 200を確認。実AI返信は利用者確認。

- [AWOP-05-10-R58](tickets/AWOP-05-10-R58-uninstall-release-integration.md)：DONE。自己登録解除を統合し、実API／DB 4件・局所40件・最終Bundleを検証。0.1.27を署名・公証してローカル配布済み。

- [AWOP-05-10-R59](tickets/AWOP-05-10-R59-codex-output-payload-invalid-investigation.md)：DONE。調査成果を受入。単発診断は成功し、過去の拒否分岐は記録不足で未特定。応答失敗自体は未解決、製品修正なし。
- [AWOP-05-10-R60](tickets/AWOP-05-10-R60-intermittent-chat-failure-diagnosis.md)：DONE。実送信とjournalの照合・診断案を受入。原因未特定、応答不具合は未解決、製品修正なし。
- [AWOP-05-10-R61](tickets/AWOP-05-10-R61-conversation-failure-diagnostics.md)：DONE。ローカル診断実装と合成検証を受入。installed Runnerへの反映・有効化と実原因観測は未実施。
- [AWOP-05-10-R62](tickets/AWOP-05-10-R62-conversation-diagnostics-integration-preparation.md)：IN_PROGRESS。既存配布版の修正を保持し診断Runnerの適用用成果物を準備。
- [AWOP-05-10-R63](tickets/AWOP-05-10-R63-cli-chat-intake-and-resume.md)：DONE。CLI新規会話・再開・承認のサーバー境界。
- [AWOP-05-10-R64](tickets/AWOP-05-10-R64-interactive-cli-chat.md)：DONE。Projectのみで新規、Request指定で再開する対話CLI。R63も完了済み。

## 通常チャットの要件整理（2026-10-05）

- [AWOP-05-10-R68](tickets/AWOP-05-10-R68-request-intake-protocol.md)：DONE。通常会話の要件整理共有契約。
- [AWOP-05-10-R69](tickets/AWOP-05-10-R69-request-intake-server.md)：DONE。通常会話から質問と契約ドラフトへの永続適用。専用DB 23件・局所21件・CI対象登録10件成功。
- [AWOP-05-10-R70](tickets/AWOP-05-10-R70-request-intake-runner.md)：DONE。Runner通常会話の構造化要件整理応答。局所68件・C11接続6件成功。
- [AWOP-05-10-R71](tickets/AWOP-05-10-R71-request-intake-integration.md)：DONE。固定ローカル成果物でRunner／サーバー／専用DB 31件を結合検証し、R72・R73のWeb質問回答経路を確認。
- [AWOP-05-10-R72](tickets/AWOP-05-10-R72-web-clarifying-question-read.md)：DONE。Web会話で保存済み未回答質問のIDと質問文を本人限定で読む。専用DB 7件成功。
- [AWOP-05-10-R73](tickets/AWOP-05-10-R73-web-clarifying-answer.md)：DONE。Webで保存済み質問を表示し、選んだ質問IDで回答する。画面統合36件とR72 fixture接続を確認。
- [AWOP-05-10-R74](tickets/AWOP-05-10-R74-local-difference-pr-delivery.md)：DONE。全差分を5 RepositoryのPRへ反映し、ローカル生成物をgitignoreで除外。必須DB66件成功。Control PlaneのCI用Runner読取Secret設定は残事項。子Ticket：[Spec](tickets/AWOP-05-10-R74-S-spec-pr-integration.md)、[Protocol](tickets/AWOP-05-10-R74-P-protocol-pr-integration.md)、[Web](tickets/AWOP-05-10-R74-W-web-pr-integration.md)、[Runner](tickets/AWOP-05-10-R74-R-runner-pr-integration.md)、[Control Plane](tickets/AWOP-05-10-R74-C-control-plane-pr-integration.md)、[Runner version同期](tickets/AWOP-05-10-R74-RV-runner-version-pr-sync.md)（DONE）。


[AWOP-05-10-R54](tickets/AWOP-05-10-R54-demo-runner-readiness-fixture.md)はDONE。Control Plane PR #131のDemo Runner fixtureをR35の受領意思・設定完了・現在Session照合契約へ合わせた。Production Gateは不変。Head 339eaa6の一般CIと必須実DB74件（0 fail／0 skip）を確認して受入。最新仕様の既存R42との採番重複を避け、ローカル受入記録をR54へ訂正した。

[AWOP-05-10-R55](tickets/AWOP-05-10-R55-runner-task-read-tagged-error.md)はDONE。Runner PR #48のTask読取Errorを既存tagged方式へ合わせ、安全なCLI案内と想定外Errorの秘匿を維持。Head d47793bの対象実IPC10件と最終CI（Integration171件・Build・unsigned配布検証）を確認して受入。

[AWOP-05-10-R56](tickets/AWOP-05-10-R56-coordinator-notification-bracketed-paste.md)はDONE。開発用Coordinator通知の本文pasteとEnterを分離した。Node 24で17 test（0 fail／0 skip）と隔離端末のpaste境界を確認して受入。既存Hostへの反映には利用者によるSession再起動が必要。

- [AWOP-05-10-R74-CI](tickets/AWOP-05-10-R74-CI-control-plane-class-gate.md)：DONE。PR #132のclass禁止Gateを修正し、既存拒否判定を保持する。

- [AWOP-05-10-R74-DB](tickets/AWOP-05-10-R74-DB-demo-critical-gate.md)：DONE。Critical DBのDemo初期分析409を現在の開始条件に沿って調査・修正。

- [AWOP-05-10-R74-M](tickets/AWOP-05-10-R74-M-manual-intake-ci.md)：DONE。専用intake CIを既存workflow_dispatch時のみ実行。

- [AWOP-05-10-R75](tickets/AWOP-05-10-R75-project-maps-ui.md)：DONE。プロジェクト構成のtoolbar配置、UUID表示、補助見出しとProvider表示を整理。
- [AWOP-05-10-R76](tickets/AWOP-05-10-R76-local-source-cleanup.md)：DONE。必要41変更fileをGroup作業ツリーに残し、不要203差分・maintenance stash4件・一時Sourceコピーを処分。C/W/R受入、未公開機能の実DB/実連携Gateは別途未確認。Commit/Push・公開なし。
- [AWOP-05-10-R77](tickets/AWOP-05-10-R77-retained-source-pr-delivery.md)：DONE。PR作成済み：CP #134、Web #40、Runner #50、仕様 #246。利用者指示により追加ローカル検証を待たず引渡し。利用者の完了確認により同期。配布/Deployなし。

## 完了状態の同期（2026-10-07）

- [AWOP-05-10-R78](tickets/AWOP-05-10-R78-cli-chat-result-investigation.md)：IN_PROGRESS。原因特定を継続。Installed CLIの開始応答検証前の失敗境界・診断消失・不足記録を調査。対象限定READ ONLY DBではCommand／現在派生Request／Messageなし。製品修正と当時のHTTP根因は未確定。

利用者の完了確認により、AWOP-05-10-R63、AWOP-05-10-R64、AWOP-05-10-R67、AWOP-05-10-R77、AWOP-05-10-R77-C、AWOP-05-10-R77-RをDONEへ同期した。過去の日付付き未完了記録は当時の履歴であり、現在の残作業として扱わない。
