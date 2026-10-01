# AWOP-02-10-C0: 作業計画見直しRoleの要件改訂

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 関連親チケット：AWOP-02-10
- 依存：なし（親の承認済み変更を固定入力とする）
- Execution Repository：`spec`
- Environment Profile：`none`
- Group：AWOP-02-10
- Integration target：main
- Group Branch：coordination/awop-release-demo-20261001

## 目的

作業計画見直しRoleの要件改訂。親Ticketの変更契約を実装／要件へ反映する。

## Write Scope

- `requirements/02-project-access.md`
- `requirements/03-request-contract.md`
- `requirements/04-workflow.md`
- `requirements/09-interface-and-artifacts.md`
- `requirements/12-acceptance-scenarios.md`

## 作業

ユーザー決定を該当する現行要件へ反映する。過去Ticket／Summary／ADRの履歴は書き換えない。「二つの追加Role」は一つのREQUEST_CREATORへ更新。見直し主体と本人の境界、Contract再承認を明記。広範な文章整理は不要。

## 受け入れ条件

- [x] TASK_PLANNER／計画Roleを要求する現行要件を整合して更新
- [x] 本人・Project・Viewer・Contract再承認の境界とREQUEST_CREATORを保持
- [x] 関連要件の参照と用語、git diff --checkが成功

## 承認済み変更（2026-10-01）

利用者は「作業計画の見直し」を独立した追加権限で制御する必要がないとして、廃止を承認した。REQUEST_CREATOR（要件・仕様の作成）は残す。本人が担当するTaskの承認済みTask Contractの範囲内の計画見直しは通常の担当者権限に含める。Queue登録前で担当Taskが未成立の場合はRequest本人の見直しを扱う。他人のRequest／Taskをこの変更だけで編集可能にしない。作業範囲変更のRequester再承認、Project境界、ACTIVE Membership、Viewer拒否、Runner本人確認、Version／状態／競合検査は維持する。

既存要件がTASK_PLANNERを持つ別参加者による見直しを記載している点は、このユーザー決定で置き換える。既存の実装と承認済み契約から本人の判定データを確認し、Task Plan全体へ他人のTaskが混在する場合に担当者であることだけで全体変更を許可しない。必要な対象情報が既存Portにない場合は、欠ける型と呼出箇所をReportに具体化し、許可を広げて代替しない。

## 実行制約

Coordinatorが受入を担当する。新規依存取得、外部接続、Commit、Push、PR、Deploy、実利用者DB変更は禁止。既存の無関係な起動修正、R4／R5成果を保持する。実装・Reviewでは共通Workflowの該当Skillとchoose-effective-testsを使う。成功済み全体検証の反復を避け、今回の認可境界を直接確認する最小の検証を選ぶ。正式Ticket、Summary、Runtime割当情報はWorkerが変更しない。

## Coordinator受入（2026-10-01）

5要件文書の差分を確認。REQUEST_CREATORを保持し、本人の計画見直し・他人／Project境界・Contract再承認を整合。requirements内の旧TASK_PLANNER／計画Role／二つの追加Roleの残存なし、差分検査成功。過去TicketとSummaryを変更していない。

Report：worker-host/worker-1/AWOP-02-10-C0/attempt-01/coordination-report.json。Pathを含む連結Snapshot SHA-256：`b0c41ff056564dd561f1129437d3b13f627e40251d36bee40e294efe649e081e`。Commit／Push／PR／Deployは未実施。
