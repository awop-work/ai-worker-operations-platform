# AWOP-09-22-C2-D1: 本人の割当TaskをCLIへ安全に返す

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/06-task-assignment.md`、`requirements/09-interface-and-artifacts.md`
- 対応AC：AWOP-09-22-C2のTask確認、着手可否、解除条件
- 親：AWOP-09-22-C2
- 依存：AWOP-09-22-C2-D0、AWOP-09-22-C1
- 所有Repository：`awop-control-plane`

## 目的

Runner経由の認証済みCLI問合せに対し、本人に割り当てられたTaskだけをControl Planeの正式状態と同じ着手判定で返す。

## Write Scope

- `src/app/api/runner/v1/tasks/`
- `src/control-server/task-assignment/`
- `src/control-server/runner-transport/`
- `src/auth/`
- `tests/unit/`
- `tests/integration/`

## 対象

- [x] Runner Credential、接続Session／Generation、Runner OwnerとCLI利用者の本人性を検証し、Projectを越えない割当Taskの読取Endpointを設ける
- [x] Web／C1の既存Task状態と着手判定から、着手可否、非公開情報を除いた理由・解除条件を導く
- [x] 権限喪失、未割当、他人のTask、切断・古いSession、読取競争時に情報を漏らさず安全停止する

## 対象外

- Task受領Mutation、Web表示、CLIの出力UI、独立した着手判定規則

## 受け入れ条件

- [x] 本人の割当Taskのみが同じServer判定に基づいて返る
- [x] 一覧取得だけでClaim、Lease、予約、Task状態は変わらない
- [x] 別利用者・別Project・古いSessionではTask内容や解除条件を返さない

## 検証

- [x] 専用`awop_test`で本人／越境／権限喪失／Session失効／読取中の状態変化を確認する
- [x] Typecheck、Lint、対象Build、`git diff --check`

## Coordinator Review（readiness）

D0契約の受入後にREADYを判定する。AWOP-09-21-C13-D1がControl PlaneのRunner Transportを使用中のため、同一Write Scopeの並行Dispatchをしない。親AWOP-09-22最終Gateまで外部GitHub公開・依存Revision固定を保留する。

## Coordinator Review（readiness 2026-09-30）

依存するC2-D0とC1はDONE。本人の割当Task読取と安全な着手判定にScopeを限定し、Mutationは対象外。専用DBで本人・越境・失効・読取競争を検証する。Control Plane Group Branchは`coordination/awop-09-21-implementation`で、C13-D1のRunner Transport共有Scopeが解放された後にDispatchする。外部公開と依存Revision固定は親Gateまで保留する。

## Coordinator Review（attempt 1）

partial Reportを回収した。本人の割当Task読取Endpointと認証・Session境界、局所Unit 6件、Typecheck、Lint、Buildを確認した。`origin/develop`と`origin/main`の取り込み後、接続箇所の型検査・Build、関連Unit 31件、差分検査は通過した。専用`awop_test`へMigrationを適用して対象Integrationをskip 0で実行したところ、Fixtureの別利用者をMembershipへ登録する前にTask担当へ指定し、`tasks_project_id_assignee_user_id_fkey`（23503）で失敗した。本人／越境／失効／読取競争と非MutationのDB Assertionは未確認。Fixtureを修正して対象DB Gateを完走するまでIN_PROGRESSを維持し、attempt 2へ変更依頼した。

## Coordinator Review（attempt 2）

otherUserのMembershipをTask作成前に追加し、読取中のSession失効Caseも加えたpartial Reportを回収した。Workerの局所Unit 6件、対象型検査・Test Build・Lint・差分検査は成功。Coordinatorの専用`awop_test`で対象Integrationをskip 0実行したところ、cleanupが`project_automation_settings`を削除せず、Project削除時に外部キー制約（23503）で停止した。cleanupの例外が本体Assertionの結果を覆っているため、後片付けを修正し、正常・拒否・読取競争・非Mutationの全Assertionを再確認する。TicketはIN_PROGRESSを維持する。

## Coordinator Review（attempt 3）

partial Reportを回収した。cleanupで`project_automation_settings`をProjectより先に削除する差分を確認した。Workerの対象型検査・Test Build・Unit 6件・Lint・差分検査は成功。Coordinatorが専用`awop_test`で対象Integrationをskip 0で実行し、1件成功・失敗0件を確認した。本人の割当のみ、別Projectと権限喪失の拒否、読取中のSession失効、受領・Lease・予約件数の非Mutation、Fixture cleanupを確認済み。Worker環境にDB設定がないためReportはpartialだが、必須DB EvidenceはCoordinatorが補完した。同じ差分を確認してcompleted Reportへ進める。

## Coordinator Review（attempt 4）

completed Reportを回収した。追加の製品差分はなく、同じHeadで対象Unit 6件、Typecheck、Test Build、差分検査が成功。前attemptのDB Schema検査とLint、Coordinatorの専用`awop_test` Integration（skip 0、1件成功、失敗0件）を引き継ぐ。Endpointの本人・Project・Session照合、C1と共通の着手判定、非Mutationと拒否系を差分・Testで再確認し、受入条件を満たす。
