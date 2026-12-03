# AWOP-03-01-D1: 非公開Conversation・認可・Audit結合

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/03-request-contract.md` 6.1〜6.3
- 対応AC：AC-01
- 親チケット：AWOP-03-01
- 依存：AWOP-03-01-D0、AWOP-02-07、AWOP-09-10-C0

## 目的

D0のRequest永続化契約へRequester限定の作成・取得、存在秘匿、取下げ、Auditを接続し、親チケットの外部境界を完成させる。

## Write Scope

- `src/app/api/projects/[projectId]/requests/`
- `src/control-server/request/request-api.ts`
- `tests/integration/awop-03-01-request-api.test.ts`
- `tsconfig.awop-03-01-d1.json`
- `implementation-tasks/summaries/tickets/03-request-contract/AWOP-03-01-D1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`src/control-server/request/request-state.ts`、`src/control-server/persistence/request-repository.ts`、Browser Project Scope実装、Audit C0実装、共有`tsconfig`、`package.json`はRead Scopeとし、変更しない。09-01-C1の認証共通境界を先取りして変更せず、受入済みのBrowser認可契約を利用する。

## 対象

- [x] Requesterだけが承認前RequestとConversationを作成・取得できる認可を実装する
- [x] Project Adminを含む他UserへRequestの存在を推測できない応答を返す
- [x] 承認前の取下げ操作をAPIからD0の状態契約へ接続する
- [x] 状態変更へ期待Versionを伝播する
- [x] Request状態変更と取下げをAuditへ記録する
- [x] DBとAPIを結ぶIntegration Testを追加する

## 対象外

- Supervisor実行、Task作成、Human Gate
- 承認後の画面Component、Runner、Map、Cancel、横断E2E

## 受け入れ条件

- [x] Requesterだけが承認前RequestとConversationを取得できる
- [x] 他Userや他ProjectからRequestの存在を推測できない
- [x] 不正遷移とstale Versionを状態変更前に拒否する
- [x] 取下げ後にClarifyingやApprovalへ進めない
- [x] 状態変更と取下げのAuditをProject Scope付きで確認できる

## 検証

- [x] API Integration Test
- [x] 他User、Project越境、不正遷移、同時更新の否定Test
- [x] Audit Eventの契約Test

## 実装メモ

D0の状態・永続化契約を正本とし、API側へ別の状態判定を複製しない。Project公開一覧や汎用Conversation APIを追加しない。

## Coordinator開始ゲート（2026-09-02）

- AWOP-03-01-D0、AWOP-02-07-D0／D1、AWOP-09-10-C0はDONEを確認済みである。
- AWOP-02-07親のAcceptanceはBrowser／Runner／Queue／Artifactをまとめて閉じる集約Gateであり、本TicketのRequester向けBrowser API開始条件とは分離する。D2／D3の未受入部分を本Ticketへ実装しない。
- Browser Session、Membership、Project Scopeは受入済みの既存契約を使う。Runner Credential、Queue、Artifact、親Acceptance未確認の境界はMockへ置き、未確認範囲をSummaryへ記録する。
- Request状態、Conversation分離、期待Version、取下げ終端性はD0のRepository契約を唯一の状態判定として利用し、API側で複製しない。

## Coordinatorレビュー再開（2026-09-03）

- PR #69のレビューを要件03 §6.3、要件02 §4.3／4.5、D0永続化契約と照合した結果、公開APIのcaller指定IDと、参照経路まで`REQUEST_CREATE`へ依存する認可に仕様矛盾があるため、受入判定を再開する。
- 公開Request／Conversation APIはserver-owned IDを生成し、caller指定の`requestId`／`conversationMessageId`を受け付けない。内部Test用のfactoryまたはAPI注入境界は維持してよいが、公開wireへ露出させない。
- 既存Request／ConversationのGETは、既存のProject閲覧権限とRequester ownershipを使う。作成・状態変更・取下げ・回答の権限は、現行Permission catalogの`REQUEST_CREATE`を使うことを明示し、読み取りと混同しない。共有認可catalogへ新しいOperationを追加しない。
- 回帰Testとして、別Projectに存在するIDのcaller指定が存在差を返さないこと、`REQUEST_CREATE`無効でも本人の非公開Request／Conversationを読めること、他Userには引き続き存在を返さないことを固定する。
- `implementation-tasks/EXECUTION_ORDER.md`の兄弟PR状態に関するSnapshot整合はCoordinatorが別途修正する。Workerは正式TicketのWrite Scope外へ広げない。

## Coordinator再受入確認（2026-09-03）

- attempt-07のWorker Summaryと実差分を照合し、公開Request／Conversationのserver-owned ID、`PROJECT_VIEW`読み取り、`REQUEST_CREATE`変更系認可、Requester ownershipの回帰Testを確認した。
- Coordinator側でD1 Typecheck、対象ESLint、コンパイル済みIntegration Test（8 passed、4 skipped：opt-in DB Gate）、`git diff --check`を再実行して成功した。Web全体Typecheckの既存Audit Route欠落は兄弟統合前の環境要因としてPR CI／Integration Gateへ委譲した。
- 最終Head `e010531541972cefca5d17a561de015f8e27ea37`に対するPR CI run 496で、Lint、Typecheck、Unit Test、Buildがすべて成功した。
- `EXECUTION_ORDER.md`の兄弟PR状態スナップショットをこのPRから除外し、レビュー指摘の仕様矛盾を解消したため、本Ticketの`DONE`を維持する。
