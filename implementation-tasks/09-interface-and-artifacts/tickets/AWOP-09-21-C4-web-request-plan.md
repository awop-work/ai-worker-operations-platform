# AWOP-09-21-C4: Web Chatと追加Role操作を新しい依頼経路に合わせる

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（先行C4-D0を除く）
- 対応要件：`requirements/02-project-access.md`（02-project-access、03-request-contract、09-interface-and-artifacts、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C1、AWOP-09-21-C2、AWOP-09-21-C3、AWOP-09-21-C15、AWOP-09-21-C16、AWOP-09-21-C4-D0、AWOP-09-21-C4-D1
- 所有Repository：`awop-web`

## 目的

Web Chatと追加Role操作を新しい依頼経路に合わせる。

## 先行Ticket

- [C4-D0](./AWOP-09-21-C4-D0-web-request-chat.md)：C2 APIを使うWeb Chatと計画相談の入力・表示
- [C4-D1](./AWOP-09-21-C4-D1-web-additional-role-settings.md)：Project設定で参加者ごとに二つの追加Roleを管理する画面

## Write Scope

- `src/app/projects/[projectId]/requests/`
- `src/app/request-contract-approval-api.ts`
- `src/app/request-contract-approval-logic.ts`
- `src/app/request-contract-approval.tsx`
- `src/app/project-settings/`
- `tests/`

## 対象

- [x] Request開始から質問・承認・初期Task確認までWeb Chat内で進める
- [x] 計画Role保有者が承認済みContractのTask Planを相談・見直しできる表示を加える
- [x] Adminが二つの追加RoleをAdmin／Memberへ付与でき、固定Permission Matrixの編集と現在ユーザー権限一覧を見せない

## 対象外

- CLI画面実装、任意のRole権限Editor

## 受け入れ条件

- [x] Web開始のRequestが画面遷移を強制されずチケット化まで進む
- [x] 権限のない参加者・Viewerへ作成／見直し操作を出さず、API拒否も正しく表示する
- [x] 初期Task、再承認待ち、Runner待機の状態を利用者が区別できる

## 検証

- [x] 画面Interaction／認可拒否Test
- [x] C16のHTTP応答形と拒否・待機状態を固定Fixtureで確認する。Web↔Control Plane↔Runnerの代表E2Eは親AWOP-09-21の最終統合Gateで確認する

## 実装メモ

所有Repositoryは`awop-web`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。

Control Planeの現行C2 HTTP RouteにはTask Planの読取／見直し入口がない。C4-D0のWeb境界はfixtureで先行できるが、親C4の受入前にControl Plane側の認可済みPlan RouteとWebからの実往復を確認する。

C2の`reviewTaskPlan`はSupervisorの構造化Proposalを受ける内部境界であり、Webの自由文をそのままPOSTする経路ではない。C3のRunner会話結果を受ける計画相談・読取経路を確認してから、親C4の本番UI接続とE2Eを受け入れる。

参加者別の追加Role現在値は[C15](./AWOP-09-21-C15-control-additional-role-read.md)がAdmin専用GETで提供する。C4-D1は固定API契約で先行できるが、親C4の受入前に本番GET／PATCHの往復を確認する。

承認済みRequestの計画読取と自由文による見直し相談の本番HTTP経路は[C16](./AWOP-09-21-C16-control-plan-chat-route.md)で用意する。C16の応答形と認可を照合してWebの標準Browser APIを接続する。

## Coordinator Review（readiness）

C1／C2／C3／C15／C4-D0／C4-D1はDONE。C16のPlan GETと相談POSTのHTTP応答形は実装済みで、現在のDB Gate失敗はFixture作成時に発生しており、そのAPI境界はまだ変更されていない。この固定済み応答形を入力としてWebのBrowser APIと画面を先行できる。C16の実DB受入とWeb↔Control Plane↔Runnerの代表往復はC4の受入前に確認する。Web Worktreeの既存Dashboard・C9差分を保持し、C4差分を識別して報告する。

## Coordinator Review（attempt-01）

WorkerはC16の計画GET／相談POSTを標準Browser APIへ接続し、Web画面で計画取得と相談を有効にした。Typecheck、Lint、対象25 Test、Buildは成功し、既存Dashboard／C9差分は保持された。C16の専用DB GateとWeb↔Control Plane↔Runnerの代表往復が未完了のため、C4はIN_PROGRESSを維持する。APIクライアントの既存所有PathをWrite Scopeに明記した。

## Coordinator Review（検証順序の変更）

利用者指示により、Repositoryをまたぐ代表E2Eは親AWOP-09-21の最終統合Gateへ移した。C4の局所受入はC16の認可済みHTTP契約とWeb側の表示・操作・拒否のTestで判断する。C16の専用DB GateはC16固有の受入条件として継続する。

## Coordinator Review（attempt-02）

WebのC16 Plan GET／相談POST、未作成と認可404の区別、Runner待機、再承認待ちの表示を確認した。対象29件、Typecheck、Lint、Build、差分Checkは成功。新たな`request-contract-approval-logic.ts`の再承認判定はC4所有の既存ファイルなのでWrite Scopeへ明記して回収した。Reportの`partial`はC16 DB Gateと全Runtime E2Eを未確認としているが、C16は既に専用`awop_test` 3/3・skip 0でDONE、全Runtime E2Eは親AWOP-09-21の最終Gateへ移行済み。C4の局所条件を再照合して完了Reportを提出する。

## Coordinator Review（attempt-03／受入）

completed Reportを回収し、C4の5 Pathを実差分で確認した。C16の認可済みPlan GET／相談POSTをWeb標準Browser APIへ接続し、未作成Plan、権限拒否・404・503、Runner待機、再承認の表示を区別している。古いRequest応答が新しいPlan状態を消さず、APIの現行権限結果が古いUI権限を上書きするTestも確認した。D0のWeb Chat、D1の追加Role設定、C16の専用DB Gate 3/3は受入済み。Worker報告の30 Test成功・skip 0、Typecheck、Lint、Buildと、CoordinatorのScope差分Checkを確認した。C4差分だけをWeb Group BranchのCommit `23c6a5f`（5ファイル）へ確定し、他Ticketの作業ツリー差分は保持した。代表Runtime E2Eは親AWOP-09-21最終Gateで実施する。
