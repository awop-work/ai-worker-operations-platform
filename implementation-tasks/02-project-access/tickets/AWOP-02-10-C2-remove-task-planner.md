# AWOP-02-10-C2: 設定画面から計画見直しRoleを除去

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 関連親チケット：AWOP-02-10
- 依存：なし（親の承認済み変更を固定入力とする）
- Execution Repository：`awop-web`
- Environment Profile：`none`
- Group：AWOP-02-10
- Integration target：develop
- Group Branch：coordination/awop-release-demo-20261001

## 目的

設定画面から計画見直しRoleを除去。親Ticketの変更契約を実装／要件へ反映する。

## Write Scope

- `src/app/project-settings/project-settings-logic.ts`
- `src/app/project-settings/project-settings-api.ts`
- `src/app/project-settings/project-settings.tsx`
- `tests/project-settings/`
- `tests/preview/fixtures.ts`

## 作業

追加RoleのCatalogとAPI parsing、設定のチェックボックスからTASK_PLANNERを除去。REQUEST_CREATORの付与／解除は維持する。確定するControl Plane契約は追加Role一覧がREQUEST_CREATORのみ、TASK_PLANNER付与入力は拒否。既存文言の「二つ」「両方」だけを関連範囲で直す。メニューR4／R5には触れない。新機能や無関係なUI整理を追加しない。C1受入前は契約Fixtureで局所検証する。

## 受け入れ条件

- [x] 作業計画の見直しチェックボックスがなく、要件・仕様の作成だけを付与／解除できる
- [x] API／型／Fixtureと新しいRole Catalogが一致
- [x] Viewer／変更不可・エラー状態を維持
- [x] 最小の関連Test、Typecheck、変更Path Lint、diff checkが成功

## 承認済み変更（2026-10-01）

利用者は「作業計画の見直し」を独立した追加権限で制御する必要がないとして、廃止を承認した。REQUEST_CREATOR（要件・仕様の作成）は残す。本人が担当するTaskの承認済みTask Contractの範囲内の計画見直しは通常の担当者権限に含める。Queue登録前で担当Taskが未成立の場合はRequest本人の見直しを扱う。他人のRequest／Taskをこの変更だけで編集可能にしない。作業範囲変更のRequester再承認、Project境界、ACTIVE Membership、Viewer拒否、Runner本人確認、Version／状態／競合検査は維持する。

既存要件がTASK_PLANNERを持つ別参加者による見直しを記載している点は、このユーザー決定で置き換える。既存の実装と承認済み契約から本人の判定データを確認し、Task Plan全体へ他人のTaskが混在する場合に担当者であることだけで全体変更を許可しない。必要な対象情報が既存Portにない場合は、欠ける型と呼出箇所をReportに具体化し、許可を広げて代替しない。

## 実行制約

Coordinatorが受入を担当する。新規依存取得、外部接続、Commit、Push、PR、Deploy、実利用者DB変更は禁止。既存の無関係な起動修正、R4／R5成果を保持する。実装・Reviewでは共通Workflowの該当Skillとchoose-effective-testsを使う。成功済み全体検証の反復を避け、今回の認可境界を直接確認する最小の検証を選ぶ。正式Ticket、Summary、Runtime割当情報はWorkerが変更しない。

## Coordinator受入（2026-10-01）

Role CatalogからTASK_PLANNERを除き、REQUEST_CREATORを保持。画面は同Catalogを描画するためComponent変更不要。APIの旧Role入力を送信前に拒否し、旧Roleを含む読取応答も拒否。Viewer／変更不可／エラー制御を維持。Reportの対象27件・製品Typecheck・変更Path Lint成功を確認し、Coordinator差分検査も成功。R4のRepository専用Read差分は既存成果として保持。C1完成後のAPI／DBとの統合は親の受入Gate。通常Checkoutへの統合はC1完了後にまとめて行い、現行APIとの不整合を避ける。

Report：worker-host/worker-3/AWOP-02-10-C2/attempt-01/coordination-report.json。Pathを含む連結Snapshot SHA-256：`ff8e2c35908e7c856fd743bd59d2d199ee1a4f8672dd2b33fff1122e6595fa41`。Commit／Push／PR／Deployは未実施。

Coordinator最終差分Snapshot：4 Path、Path／内容SHA-256集約 `d81d67ea6bce2e3e8fd7211a786ff544510eb971900a71213fce607d02d16974`。対象Worker Worktreeで検証済み成果を保持。通常Web作業ツリーの別変更を上書きせず、Commit／Push／Deployは行っていない。
