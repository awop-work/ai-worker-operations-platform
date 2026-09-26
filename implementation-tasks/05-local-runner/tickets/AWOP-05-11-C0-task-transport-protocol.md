# AWOP-05-11-C0: 一般Task HTTPS Pull Protocol

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-protocol`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6、[09 Interface and Artifacts](../../../requirements/09-interface-and-artifacts.md) 節15.1
- 対応AC：AC-07、AC-08、AC-18、AC-21
- 依存：AWOP-05-05、AWOP-05-06、AWOP-09-01、AWOP-09-02、AWOP-07-12-R6
- Environment Profile：`none`

## 目的

一般TaskのCommand claimとRunner message送信を、既存Runner Session、Versioned Envelope、Operation identityへ結合したHTTPS pull wireとして固定する。Control PlaneとRunnerが独自Endpoint、Frame、field、再送規則を推測しない共有契約を提供する。

## Write Scope

- `runner-transport-contract.ts`
- `runner-api/task-transport.ts`（新規）
- `runner-api/index.ts`
- `tests/task-transport.test.ts`（新規）
- `tests/boundary-entrypoints.test.ts`

`package.json`、`package-lock.json`、Browser API、Remote Cancel契約、Runtime Repository、正式Ticket状態は変更しない。ProtocolはRuntime Service、HTTP client、Server Routeを実装しない。

## 対象

- [x] 初期transportを`HTTPS_PULL`へ固定し、Command claimとmessage ingressの固定Version／Endpointを定義する
- [x] Command claim requestをRunner ID、Session ID、Restore Generationで定義し、Client指定Projectを配送先選択に使わない
- [x] Claim responseを`CLAIMED`／`EMPTY`／`PAUSED`とし、`CLAIMED`はServer-authenticatedな`command` messageを1件だけ持つ
- [x] Runner message ingressを`result`／`event`／`artifact`／`git-operation-report`／`heartbeat`へ限定する
- [x] 既存Versioned Envelope、Operation ID、payload digest、Project／Repository／Task／Execution identityを再利用する
- [x] request／response／messageのvalidatorとserializerを公開し、未知version、余分field、不正identity、kind不一致を拒否する

## 対象外

- WSS Frame、socket lifecycle、custom server、接続Registry
- Control Plane Route、DB、認証Middleware、Runner HTTP client
- Domain payloadの再設計、Remote Cancel契約の統合、Browser API変更
- Credential、Token、URL、Local absolute Path、Raw Logを含む契約

## 受け入れ条件

- [x] Consumerが`@awop/protocol/runner-api`だけからEndpoint、request／response、message契約を利用できる
- [x] 同じOperation IDの再送に必要なidentityとpayload digestをwire上で欠落させない
- [x] `command`をRunner message ingressへ送り返す経路と、RunnerがProjectを任意選択するclaimを拒否する
- [x] Secret、Credential、Token、Raw Log、Local absolute Path用fieldを公開契約へ追加しない
- [x] Remote Cancelの既存公開契約と互換性を維持する

## 検証

- [x] 正常系：claim、各message kind、serialize／parse round trip
- [x] 否定系：未知version、余分field、kind不一致、欠落identity、stale Session形状、Secret相当field
- [x] `npm run typecheck && npm test && npm run build && npm pack --dry-run`
- [x] `git diff --check`
