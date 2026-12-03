# AWOP-09-01-C1: Browser／Runner認証境界・Project Scope結合

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.1
- 対応AC：AC-03、AC-08、AC-13、AC-17、20.1
- 親チケット：AWOP-09-01
- 依存：AWOP-09-01-C0、AWOP-02-07

## 目的

C0の共通API契約へBrowser SessionとRunner Credentialの異なる認証境界を接続し、全EndpointでProject Scopeと対象Entityを検証する。

## Write Scope

- `src/control-server/api/internal-api-auth.ts`
- `tests/unit/internal-api-auth.test.ts`
- `tests/integration/awop-09-01-auth-scope.test.ts`
- `tsconfig.awop-09-01-c1.json`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-01-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`src/control-server/authorization/project-scope.ts`、`project-scope-browser.ts`、`project-scope-runner.ts`、`src/auth/**`、Domain Route、共有`tsconfig`、`package.json`はRead Scopeとする。既存のBrowser／Runner Scope実装、05側Credential／Transport、Domainの状態変更を変更しない。

## 対象

- [x] Browser Session用認証Middlewareを実装する
- [x] Runner Credential用認証Middlewareを実装する
- [x] Project Scopeと対象Entityの対応をEndpoint境界で検査する
- [x] 未参加Projectや失効Runnerからの要求を存在秘匿応答で拒否する
- [x] C0のVersion、Payload、Size検証を認証・状態変更前の適切な順序へ接続する
- [x] BrowserとRunnerの認可契約Testを追加する

## 対象外

- 各Domainの状態変更規則
- 外部プログラム向けAPI Token
- 個別画面Component

## 受け入れ条件

- [x] Browser SessionとRunner Credentialの認証境界が分離される
- [x] 未参加Projectや失効Runnerから対象Entityの存在を推測できない
- [x] 全EndpointでProject Scopeと対象Entityの対応を確認できる
- [x] C0のSchema／Version／Size契約を迂回して状態変更できない

## 検証

- [x] Browser／Runner認可のAPI契約Test
- [x] Project越境、失効Runner、未参加Userの否定Test
- [x] Version／Payload検証と認証境界の結合Test

## Coordinator受入確認（2026-09-03）

- C1 Summary、`src/control-server/api/internal-api-auth.ts`、専用Unit 11件、Integration 5件、Scoped TypeScript検査、Scoped ESLint、`git diff --check`を確認した。
- Production Request RouteのC0接続は、レビュー修正Follow-up `AWOP-09-01-I1-R1`で実差分とIntegration 1件を確認した。invalid Envelopeで認証・状態変更へ到達しない。
- Browser／Runnerの認証境界、Project／対象Entity一致、未参加／越境／失効Runnerの存在秘匿、C0検証順序はC1 Summaryと専用Testで確認した。

## 実装メモ

共通API SchemaはC0を利用し、BrowserとRunnerで分けるのは認証Middlewareだけとする。Project Scope判定を各Domainへ重複実装しない。

## Coordinator開始ゲート（2026-09-02）

- AWOP-09-01-C0、AWOP-02-07-D0／D1はDONEを確認済みである。
- AWOP-02-07親のAcceptanceは集約Gateであり、C0と受入済みBrowser Scope契約を使う本C1の共通認証境界実装開始を止めない。
- Runner側は、既存のcredential-freeな`RunnerProjectScopePrincipalVerifier`／opaque Principal境界を利用する。未受入のAWOP-02-07-D2、AWOP-05-03、AWOP-05-05のCredential値・Keychain・Transport wireはMockまたは注入Portで検証し、C1でmint・再認証・Transport実装を行わない。
- 未対応Version、Payload、Size検証はC0の検証を認証・Scope判定より前に通す。親Acceptance未確認のQueue／Artifact入口は本Ticketの実装対象に拡張しない。
