# AWOP-10-18-C3-R3: macOS D3 Host Runnerの責務分割

- 状態：IN_PROGRESS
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
- `implementation-tasks/summaries/AWOP-10-18-C3-R3/`

## 対象

- [ ] bundle layout、Info.plist、entitlement、provisioning profile、signed identity、macOS versionの検証責務を内部Moduleへ分ける
- [ ] broker processの起動、bounded stdout／stderr、safe result parse、temporary directoryのruntime-root境界とcleanup責務を内部Moduleへ分ける
- [ ] `executeD3HostRequest`、`runD3HostSideAttempt`、`parseD3HostRequest`、`parseD3HostSafeResult`、environment builder、reason／status契約と既存Callerを維持する
- [ ] environment allowlist、bundle identity／signature／entitlement検証、timeout／max buffer、GUI output拒否、cleanup failureのfail-closed挙動、secret非転送を維持する
- [ ] 既存scenario／fixtureを直接compiled Testとして実行できる状態を保ち、import-only入口や重複Test経路を追加しない

## 対象外

- AWOP-05-03-D3の要件、macOS／Keychain／LaunchAgent契約、safe result／reason code、worker-host routing、外部接続の変更
- `scripts/agents/worker-host.ts`、他のAgent command、Product Source、requirements、Schema、Migration、正式Ticket、既存Summaryの変更
- Test assertion、Skip／platform gate、fixture意味、秘密値の取得・記録・送信
- `implementation-tasks/runtime`、Git履歴、依存Package、全体回帰Commandの反復

## 受け入れ条件

- [ ] bundle verificationとbroker／cleanupが責務別の内部Moduleに分かれ、元のhost runnerが公開Facadeとして残っている
- [ ] 既存の全公開Export、`worker-host.ts` Caller、D3 scenario／fixtureが解決し、不要な再Export・循環依存・互換Layerがない
- [ ] fail-closed、environment／path allowlist、signature／identity／entitlement／version、bounded process、temporary cleanup、secret非転送の契約が維持される
- [ ] 既存D3 Testのcase、assertion、Test name、platform／process gateが意味を変えずに維持される
- [ ] Write Scope外のSource／Test／設定／Document／Migration／Package差分がない
- [ ] Summaryに責務境界、Security境界、公開入口維持、変更File、局所Validation、未分割理由を記録する

## 検証

- [ ] `npm run typecheck:repository-agents`
- [ ] `npm run build:repository-agents:compiled`
- [ ] D3の既存compiled scenario／fixture関連Test
- [ ] 対象FileのESLint
- [ ] `git diff --check`

## 実装メモ

行数削減や新規公開APIの追加を目的にしない。bundle verificationとbroker／cleanupの内部境界を分ける際も、request parser、safe result contract、environment allowlist、temporary cleanupの順序を一つの安全入口から追跡できるようにする。安全境界の意味を変更する必要が出た場合はScopeを拡張せず、Summaryで返す。

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 起点Ticket：`AWOP-10-18-C3-R1`
- 起点Evidence：`macos-d3-host-runner.ts`にbundle verification、broker process、temporary cleanupが混在することを再監査で確認した。C3-R1の監査中は実装せず、本Ticketへ分離した。
