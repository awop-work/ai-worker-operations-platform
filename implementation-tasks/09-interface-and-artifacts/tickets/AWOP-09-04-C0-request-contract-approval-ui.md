# AWOP-09-04-C0: Request・Contract・Approval画面

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 対応AC：AC-01、AC-19、AC-22
- 親チケット：AWOP-09-04
- 依存：AWOP-03、AWOP-09-01
- 所有Repository：`awop-web`

## 目的

Requester向けRequest Chat、Task Contract確認、Approval操作を非公開境界とVersion契約に沿って提供する。

## Write Scope

- `src/app/**`（Request／Contract／Approval画面と、そのC0に必要なRoute／表示状態の追加・局所修正だけ）
- `src/browser/api-client.ts`、`src/browser/index.ts`（C0の既存Browser API Client接続に必要な変更だけ）
- `tests/request-contract-approval.test.ts`（非公開Request、stale Contract Version、Approval送信条件を保証する最小Test）
- `tests/api-client.test.ts`（C0のClient接続変更に伴う既存Caseの最小修正だけ）

`awop-control-plane`、`awop-protocol`、DB／Schema／Migration、認証・認可・Domain状態遷移、既存APIのServer実装、`package.json`、共有設定、不要なSnapshot／E2E／全体回帰Testは変更しない。UIは既存の固定Version API ContractとServerの最終判定を利用し、画面側へDomain状態機械や認可を複製しない。追加のTest framework、依存Package、共有設定が必要になった場合は実装を広げず`followup_requests`へ返す。

## 対象

- [x] Request Chatを実装する
- [x] Contract Version確認を実装する
- [x] Approval／再承認操作を接続する

## 受け入れ条件

- [x] 承認前RequestをRequester以外に表示しない
- [x] stale Contract Versionへの承認を送信しない
- [x] Domain状態遷移をUI側へ複製しない

## 検証

- [x] Request／Approval UI Test

## Coordinator開始ゲート（2026-09-15）

- `AWOP-03`の正式Ticket群と`AWOP-09-01`は`DONE`として受入済みであり、C0の依存を満たす。
- `AWOP-08-09-C0`は`awop-control-plane`でWorker-1が実行中だが、本Ticketは`awop-web`だけを所有するため、Control Plane／Protocolの変更を行わず並行実行できる。
- Requestの非公開境界、Contract Version、Approval可否の最終判断は既存のServer／API Contractを正本とし、UIは送信前の表示・入力制御に限定する。
- 機能保証に必要な最小Testだけを追加し、汎用Component Snapshot、重複するAPI否定Test、画面全体E2E、全体回帰Testは追加しない。

## Coordinator Review（2026-09-15）

- Worker-2の`AWOP-09-04-C0` attempt-01 Reportを確認し、`partial`として収集した。Web側のRequest Chat／Contract／Approval UI、対象Lint、Typecheck、6 Test、Build、`git diff --check`は確認済みである。
- 現行Control PlaneのRequest詳細GETはRequest Recordだけを返し、承認後専用の`approved-public-projection`は承認前Draftを対象にしない。既存Contract Version Storeの`readLatestPending`をRequester詳細GETへ接続する受入条件は未確認のため、本Ticketは`IN_PROGRESS`を維持する。
- 未接続のControl Plane境界は[AWOP-09-04-C0-I1](./AWOP-09-04-C0-I1-requester-contract-version-read-projection.md)へ分離し、`none`／`control-plane`でWorker-1へDispatchした。I1 attempt-01は`partial`、attempt-02はHost環境`blocked`として収集済みで、専用DB IntegrationのCoordinator Gateまたは環境回復後のretryを経て、Webの既存`contractVersion` adapterとの接続を再確認し、C0の受入を行う。

## Coordinator Follow-up（2026-09-15）

- `AWOP-09-04-C0-I1`のattempt-05を確認し、専用`awop_test` Integration 2/2を含む必要なEvidenceを満たしたためI1を`DONE`へ受入した。
- C0の既存Web差分を変更せず、I1が追加した既存Request詳細GETの`contractVersion` ResponseをWebの既存adapterが利用できること、Requester-only／stale Version／Approval送信条件を再確認するため、`none`／`web`でWorker-2へ再Dispatchする。

## Coordinator受入記録（2026-09-15）

- attempt-02のReportとWeb実差分を確認した。Request Chat、Requester-onlyのContract確認、Approval／再承認操作、same-origin API／CSRF境界、stale Versionの再取得・送信停止を既存のWrite Scope内で確認した。attempt-02で製品コードの追加変更はない。
- `npm run test` は6/6、Request detail `contractVersion` adapter smoke、`npm run lint`、`npm run typecheck`、`npm run build`、`git diff --check`が成功した。
- Control Planeの`AWOP-09-04-C0-I1`を`DONE`へ受入済みであり、既存Request詳細GETのRequester-authorized `contractVersion` projectionをWeb adapterが利用することを再確認した。UIはServerの認可・状態遷移を代替せず、Contract Version／Request bindingの不一致を送信前に拒否する。
- ブラウザProviderがHostで利用できず画面の手動Screenshot検査は未実施だが、Ticket指定のUI Test、Typecheck、Buildとadapter smokeは成功している。未追跡のBuild生成物は既存差分として保持し、Ticket外の変更は行っていない。

## Coordinator PR記録（2026-09-16）

- 受入済みのWeb差分をTicketのWrite Scope 10ファイルに限定して分離し、[Web PR #5](https://github.com/awop-work/awop-web/pull/5)を作成した。
- PRの存在はTicket受入の代替ではなく、C0は既存のCoordinator受入Evidenceにより`DONE`、PRはmerge待ちとして管理する。

## Coordinator親PR再編成（2026-09-17）

- 親チケットごとに単一PRとするため、既存の[Web PR #5](https://github.com/awop-work/awop-web/pull/5)をAWOP-09-04親のWeb側単一PRとして維持し、C2の現行部分成果を同じ09-04 Branchへ追加した。C0の受入状態`DONE`と既存Evidenceは変更しない。
