# web-preview-batch-failure-review 実行Summary

- Task: web-preview-batch-failure-review
- Worker: slot-1
- Attempt: 6e5cab12-820e-4f84-a983-f21588b3dbd0
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-10-28T05:33:27.505Z

## 実行結果

3件について、会話とメンバーのプレビュー応答不足、およびViewerテストの古いセレクターを特定した。Request詳細本体の独立した失敗原因と、修正後の実行結果は未確認。

## 変更Path

- なし

## 検証

- 静的なソース・契約確認: 実施。指定された制約に従い、テスト、ブラウザー、DB、外部通信は実行していない。

## Findings

- 報告（未検証）: Request会話はfixtureの問題。web/tests/preview/server.ts:493のGET応答はmessagesだけだが、web/src/app/request-contract-approval-api.ts:293はunresolvedQuestions配列も必須とし、欠落時にINVALID_RESPONSEとなる。control-plane/src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:189はmessages、unresolvedQuestions、replyPending、replyStateを返し、回答済み質問があればansweredQuestionsも返す。最小修正案は、このシナリオの実態に合うunresolvedQuestions: []、replyPending: false、replyState: {status: 'IDLE'}を追加すること。メッセージ本文の表示と所有者以外の非公開確認は維持する。POSTのプレビュー応答にもControl Planeが返すreplyStateがないため、回答操作を検証する場合は合わせて契約を確認する。
- 報告（未検証）: Request詳細本体の原因は未確定。web/tests/preview/server.ts:485の応答形状はControl Planeの同GETと同じくRequestの各フィールドと任意のcontractVersionを返し、現在のfixtureはweb/src/app/request-contract-approval-api.ts:185、:385の主要必須フィールドを備える。会話パーサーの失敗は観測された待機条件を説明するが、詳細データ自体も取得不能だったという観測については、実行時の応答・エラーを確認していないため別の原因を断定できない。control-plane/src/app/api/projects/[projectId]/requests/[requestId]/route-implementation.ts:98では対象と本人の読取が必要であり、requirements/03-request-contract.md:130は未承認RequestをRequester限定とする。プレビューのvisiblePreviewRequestによる所有者・Project照合と、他ユーザーへの404確認を維持する。
- 報告（未検証）: Adminのメンバー読込はfixtureの問題。web/tests/preview/server.ts:393のmembersForはuserId、displayName、roleKey、status、versionを返すが、web/src/app/project-settings/project-settings-api.ts:600はisProjectCreatorのbooleanも必須とする。欠落するとINVALID_RESPONSEがunavailableに変換され、報告された表示になる。control-plane/src/app/api/projects/[projectId]/members/route-implementation.ts:378も同フィールドを検証・返却し、:507でProject Adminを認可する。最小修正案は実際のプレビューProject作成者に対応する値を各メンバーへ付与すること。Adminで参加者名と固定役割を確認し、Member・Viewerの403と非公開情報の検査を維持する。
- 報告（未検証）: Viewer承認のタイムアウトは古いテスト期待。web/tests/preview/browser-smoke.ts:852はTask一覧でdetails[aria-label='競合したMap Changeを確認するの判断情報']を探すが、web/src/app/project-dashboard/project-dashboard.tsx:1021のProjectTaskListはTaskCardを表示する。該当detailsは:425のDashboard用TaskBoard内にあり、Dashboardでも現在ユーザーに割り当てられたTaskに限定される。最小修正案は一覧の対象Task詳細リンクを開き、詳細の進行情報にある承認者のdt/ddでAki Satoを確認すること（同ファイル:1867）。テキスト全体の偶然の一致ではなく対象Taskと承認欄に紐づける。
- 報告（未検証）: Viewerの期待値は、web/tests/preview/fixtures.ts:893の実承認者user-adminとawaitingCurrentUser=falseに基づく。Control Planeのdashboard-read/route-serialization-map-change-approval.ts:55もcurrentApproverDisplayNameとawaitingCurrentUserを返す。Viewerを承認者として表示せず、判断の送信権限を与えないことを保持する。requirements/07-conflict-and-gates.md:280は現在の承認者を表示することを求める。
- 報告（未検証）: 追加の契約上の曖昧さ: Control Plane会話GETは:175付近でmessageIdのないUNCONFIRMEDまたはPENDINGを返し得る一方、web/src/app/request-conversation-state.ts:12はそれらに既存messageIdを要求する。今回のfixture不足とは別条件であり、実際の依存実装がその形を返すか未確認のため製品不具合とは断定しない。
- 報告（未検証）: 作業ツリーには多数の未コミット変更が存在した。指定された識別子と実行時スナップショットの一致は確認していないため、診断は読み取った現在のファイルに限る。

## Follow-up

- 会話・メンバーの応答を契約に合わせ、Viewer検査を対象Task詳細へ移した後、既存のprivacy、認可、keyboard、draft/saved Mapの検査を維持して対象テストと実ブラウザーを再実行する。
- 会話修正後もRequest詳細が失敗する場合は、detailとconversationそれぞれのHTTP応答およびUIのエラー状態を確認する。messageIdのないreplyStateについてはControl Planeの実際の生成条件とProtocol契約を照合する。
