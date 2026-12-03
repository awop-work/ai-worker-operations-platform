# AWOP-10-18-C3-R3: macOS D3 Host Runnerの責務分割

- 状態：DONE
- 優先度：P2
- 見積もり：1.5人日
- 親チケット：AWOP-10-18
- 関連Ticket：AWOP-10-18-C3-R1、AWOP-10-18-C3-F1、AWOP-10-18-C3-F4-R1、AWOP-05-03-D3、AWOP-05-03-D3-R1、AWOP-05-03-D3-R2
- 対応要件：AWOP-05-03-D3（macOS／Keychain実証の安全境界）
- 依存：AWOP-10-18-C3-R1、AWOP-10-18-C3-F1、AWOP-10-18-C3-F4-R1、AWOP-05-03-D3-R1、AWOP-05-03-D3-R2

## 目的

`macos-d3-host-runner.ts`に同居しているsigned bundle／plist／entitlement／version検証と、broker process／temporary file cleanupを内部責務に沿って分離する。D3の公開実行入口、safe result／reason code、worker-host経路、macOS／processのfail-closed安全境界は変更しない。

## Write Scope

- `scripts/agents/macos-d3-host-runner.ts`
- `scripts/agents/macos-d3-host-bundle.ts`
- `scripts/agents/macos-d3-host-broker.ts`
- `tests/unit/agent-macos-d3-host-runner/`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-R3/`

## 対象

- [x] bundle layout、Info.plist、entitlement、provisioning profile、signed identity、macOS versionの検証責務を内部Moduleへ分ける
- [x] broker processの起動、bounded stdout／stderr、safe result parse、temporary directoryのruntime-root境界とcleanup責務を内部Moduleへ分ける
- [x] `executeD3HostRequest`、`runD3HostSideAttempt`、`parseD3HostRequest`、`parseD3HostSafeResult`、environment builder、reason／status契約と既存Callerを維持する
- [x] environment allowlist、bundle identity／signature／entitlement検証、timeout／max buffer、GUI output拒否、cleanup failureのfail-closed挙動、secret非転送を維持する
- [x] 既存scenario／fixtureを直接compiled Testとして実行できる状態を保ち、import-only入口や重複Test経路を追加しない

## 対象外

- AWOP-05-03-D3の要件、macOS／Keychain／LaunchAgent契約、safe result／reason code、worker-host routing、外部接続の変更
- `scripts/agents/worker-host.ts`、他のAgent command、Product Source、requirements、Schema、Migration、正式Ticket、既存Summaryの変更
- Test assertion、Skip／platform gate、fixture意味、秘密値の取得・記録・送信
- `implementation-tasks/runtime`、Git履歴、依存Package、全体回帰Commandの反復

## 受け入れ条件

- [x] bundle verificationとbroker／cleanupが責務別の内部Moduleに分かれ、元のhost runnerが公開Facadeとして残っている
- [x] 既存の全公開Export、`worker-host.ts` Caller、D3 scenario／fixtureが解決し、不要な再Export・循環依存・互換Layerがない
- [x] fail-closed、environment／path allowlist、signature／identity／entitlement／version、bounded process、temporary cleanup、secret非転送の契約が維持される
- [x] 既存D3 Testのcase、assertion、Test name、platform／process gateが意味を変えずに維持される
- [x] Write Scope外のSource／Test／設定／Document／Migration／Package差分がない
- [x] Summaryに責務境界、Security境界、公開入口維持、変更File、局所Validation、未分割理由を記録する

## 検証

- [x] `npm run typecheck:repository-agents`
- [x] `npm run build:repository-agents:compiled`
- [x] D3の既存compiled scenario／fixture関連Test
- [x] 対象FileのESLint
- [x] `git diff --check`

## 実装メモ

行数削減や新規公開APIの追加を目的にしない。bundle verificationとbroker／cleanupの内部境界を分ける際も、request parser、safe result contract、environment allowlist、temporary cleanupの順序を一つの安全入口から追跡できるようにする。安全境界の意味を変更する必要が出た場合はScopeを拡張せず、Summaryで返す。

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 起点Ticket：`AWOP-10-18-C3-R1`
- 起点Evidence：`macos-d3-host-runner.ts`にbundle verification、broker process、temporary cleanupが混在することを再監査で確認した。C3-R1の監査中は実装せず、本Ticketへ分離した。

## Coordinator受入確認

- Report `implementation-tasks/runtime/worker-host/worker-2/AWOP-10-18-C3-R3/attempt-01/coordination-report.json` とSummary `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-R3/20260904T062634Z-worker-2.md`を確認し、`_collect AWOP-10-18-C3-R3`を実行した。
- Reportの変更Pathは本TicketのSource 3件とSummaryだけであり、`worker-host.ts`、Test、requirements、Schema、Migration、Package、runtimeへの変更はない。並行中のR2変更は別Pathとして保持されている。
- `macos-d3-host-runner.ts`を公開Facade（400行）、`macos-d3-host-bundle.ts`をBundle検証（548行）、`macos-d3-host-broker.ts`をBroker／temporary cleanup（325行）へ分離した。Bundle Moduleは一つの検証Contractを所有し、行数だけを理由に追加分割していない。
- 公開Export、`worker-host.ts` Caller、D3 scenario／fixture、environment／path allowlist、signature／identity／entitlement／version、timeout／bounded output、cleanup failureのfail-closed、secret非転送を確認した。
- Worker Validation：`npm run typecheck:repository-agents`、`npm run build:repository-agents:compiled`、D3 compiled scenario 28 pass・0 fail・0 skip、対象ESLint、公開Facade／Caller smoke、`git diff --check`が成功した。実macOS signed Bundle／Keychain実行は親D3の既存Gateへ委譲する。
