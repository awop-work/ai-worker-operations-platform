# AWOP-02-10-R1: PR #123の旧Planner Fixtureを現行契約へ整合

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 関連親チケット：AWOP-02-10
- 依存：AWOP-02-10-C1、AWOP-02-10-C2
- Execution Repository：awop-control-plane
- Environment Profile：none
- Group Branch：delivery/awop-coordinated-fixes-20261001
- Integration target：develop

## 目的・失敗Evidence

利用者がまとめPRのCI失敗修正を依頼。Control Plane PR #123 Head 1453551、Run 36809085180の通常checkが5失敗。C16 Plan Routeの4件はcanReviewPlan false対true、POST403対200／409。C5 production compositionの1件はREQUEST_PLAN_CONTROL_AUTHORIZATION_DENIED。Web PR #26のCIは成功済み。

CoordinatorのSource確認：C16の既定SessionはPLANNER_IDでRequesterとは別人。C5のapprovedProjectionにrequesterUserIdがなく、Task fixtureにassigneeUserIdがない。02-10では現行full-Plan見直しはRequester本人・未割当Taskだけを許可し、Project内Readは維持する。実際の失敗原因をFixture／呼出Actor／状態に追跡し、既存Testを現行の承認済み契約へ整合する。

## Write Scope

- tests/unit/awop-09-21-c16-plan-route.test.ts
- tests/unit/awop-09-21-c5-conflict-gate-control.test.ts

## 受け入れ条件

- [x] CI失敗5件の原因を説明し、既存Fixture・Actor・期待値を正式契約へ整合
- [x] Requester本人の未割当Plan正常系と、別人・Viewer・Project・Version・失効の拒否を維持
- [x] Project内Plan ReadとConflict Gateの質問／Contract再承認／Admin Gate境界を保持
- [x] 対象Compile・関連2ファイルTest・変更Path Lint・diff checkが成功

## 制約

Coordinatorが最終受入と同PRへのCommit／Pushを行う。新規機能・新Test Case・テストのSkip／削除・認可の緩和・公開Protocol変更を行わない。Task指定見直しは02-11 BACKLOGであり、この修正で実装しない。Testの期待値だけを緩めず、成功ScenarioはRequester本人・未割当という正しい前提を明示し、既存の別人拒否・不正Project・stale条件を保持する。既存C5Scenarioが本来別契約を要求すると判明した場合は具体的なSourceと要件をReportし、推測で変更しない。

固定Protocol361d659生成物・Prisma Clientは準備済み。CIの失敗を再現根拠に使えるため、成功済み全体Test／Build／DBを反復しない。既存compileとJITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --testで対象2ファイルだけ検証する。DB・外部接続・Install・Commit／Push・正式Ticket／Summary編集は禁止。別Scopeの受入済み差分を保持する。

## Coordinator受入とPR反映（2026-10-01）

Reportと2ファイルの実差分を確認。Requester本人・未割当の正常系へFixtureを整合し、別人拒否、Project境界、Version、質問／Contract再承認／Admin Gateの既存検査を保持した。関連22件成功・0失敗・0Skip、Compile成功。ReportのLint Commandにファイル名の誤記があったため、Coordinatorが正しい2 Pathを指定してLintとdiff checkを実行し成功。製品認可条件、新Test Case、Skipは追加していない。修正Commit `513946c9` を既存Control Plane PR #123へPush。[CI Run 36810939821](https://github.com/awop-work/awop-control-plane/actions/runs/36810939821)は通常check（4分24秒）とCritical database gates（2分56秒）が成功。任意のDatabase gates matrixはWorkflow条件によりSkip。Merge／Deployは未実施。
