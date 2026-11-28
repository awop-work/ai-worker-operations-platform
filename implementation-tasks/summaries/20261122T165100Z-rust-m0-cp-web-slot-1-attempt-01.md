# rust-m0-cp-web 実行Summary

- Task: rust-m0-cp-web
- Worker: slot-1
- Attempt: 65c6a4aa-1b8d-4fc8-a4c9-8b45044ec696
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-22T16:51:00.033Z

## 実行結果

Control Planeのroute.ts 74モジュール、明示exportされた96 method/path、およびWebの主要通信入口を棚卸しした。C1〜C9・P3/P4の作業定義が指定読取範囲内で確認できず、割当は未実施。非HTTP内部契約とWeb互換対象の網羅的な照合も未完了。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git rev-parse 26d9455^{tree}; git rev-parse 59972c7^{tree}: control-plane HEADは26d9455。指定のdevelopとmainのtreeは同一。web HEADは08b9f11。指定範囲の作業ツリー差分は両方とも検出されなかった。
- rg --files src/app/api; rg -n 'export (\{|async function|function|const)|from .+route' src/app/api -g 'route.ts': route.tsの列挙とmethod exportを照合。複数行exportと別routeからの再exportも確認した。テストやサービスは実行していない。

## Findings

- 報告（未検証）: 観測事実: 以下はcontrol-plane 26d9455のsrc/app/api配下のroute.tsを対象とする一覧。各pathは対応する src/app/api/<path>/route.ts に由来し、[]は動的セグメント。列挙は明示exportの集計であり、フレームワークによる暗黙のHEAD・OPTIONS応答は含めない。
- 報告（未検証）: 認証・共通・招待: GET /api/auth/github/callback; GET /api/auth/github/start; POST /api/auth/logout; GET /api/auth/me; GET,POST /api/auth/me/runners/[runnerId]/availability; DELETE /api/auth/me/runners/[runnerId]; POST /api/auth/session/activity; GET /api/health; POST /api/invites/[token]/accept; POST /api/invites/[token]/confirmation-code; POST /api/invites/[token]/decline; GET /api/invites/[token]。
- 報告（未検証）: Project API一覧。以下の各相対pathの前に /api/projects を付ける: GET,POST /; DELETE,GET /[projectId]; GET /[projectId]/audit; GET /[projectId]/audit/[auditEventId]; GET,POST /[projectId]/baseline-analysis; GET /[projectId]/baseline-drafts; GET,PATCH,POST /[projectId]/baseline-drafts/[draftId]; GET /[projectId]/dashboard; GET /[projectId]/human-gates; POST /[projectId]/human-gates/[humanGateId]; GET,POST /[projectId]/invites; GET,DELETE /[projectId]/invites/[inviteId]; GET /[projectId]/maps; DELETE,GET /[projectId]/members; GET /[projectId]/members/removal-snapshots; GET,POST /[projectId]/repository-runner-bindings。
- 報告（未検証）: Project API続き。同じく /api/projects を前置: GET,POST /[projectId]/requests; GET,PATCH,DELETE /[projectId]/requests/[requestId]; POST /[projectId]/requests/[requestId]/approval; GET,POST /[projectId]/requests/[requestId]/conversation; GET /[projectId]/requests/[requestId]/impact-analysis; GET /[projectId]/requests/[requestId]/plan; POST /[projectId]/requests/[requestId]/plan/review; GET,PATCH /[projectId]/roles; GET /[projectId]/roles/assignments; GET,PATCH,POST,DELETE /[projectId]/settings; GET /[projectId]/settings/runners; GET /[projectId]/tasks/[taskId]; GET,POST /[projectId]/tasks/[taskId]/assignment; GET,POST /[projectId]/tasks/[taskId]/comments; GET,POST /[projectId]/tasks/[taskId]/finalizer; GET,POST /[projectId]/tasks/[taskId]/integration-confirmation。
- 報告（未検証）: Runner API一覧。以下はすべてPOSTで、各相対pathの前に /api/runner/v1 を付ける: /availability; /commands/claim; /conversation/approval; /conversation/claim; /conversation/context; /conversation/delivery; /conversation/results; /conversation/send; /conversation/start; /credentials; /finalizer; /finalizer/claim; /finalizer/delivery; /initial-analysis/claim; /initial-analysis/messages; /initial-analysis/progress; /messages; /pairing-codes; /reauthenticate; /reauthentication-codes; /register; /remote-cancel/claim; /remote-cancel/post-revert-confirmations; /remote-cancel/results; /repository-bindings; /session/connect; /tasks/claim; /tasks/decision; /tasks/read; /unregister。
- 報告（未検証）: 再exportの明示例: control-plane src/app/api/runner/v1/conversation/results/route.ts は delivery/route.ts のPOSTを再exportする。src/app/api/projects/[projectId]/members/removal-snapshots/route.ts はmembers実装のGET_REMOVAL_SNAPSHOTSをGETとして、settings/runners/route.tsはsettings実装のGET_PERSONALをGETとして公開する。plan/review/route.tsも親plan実装のPOSTを公開する。別pathとして上記一覧に展開済み。
- 報告（未検証）: Web 08b9f11の共通入口はweb src/browser/api-client.ts。same-origin credentials、no-store、JSON、x-csrf-token、任意のidempotency-key、エラーcode、DELETE時204を扱う。直接通信もweb src/browser/session-activity.ts、src/app/current-user/current-user-api.ts、src/app/project-settings/project-settings-api.ts、src/app/project-maps/project-maps-api.tsにある。ログインはsrc/app/login/page.tsxとsrc/app/invite-acceptance/invite-acceptance-logic.tsのGitHub開始リンクを使う。
- 報告（未検証）: Webの利用箇所として、project-dashboard/project-dashboard-api.tsとtask-assignee-api.ts、request-center/request-center-api.ts、request-contract-approval-api.ts、request-impact-analysis-api.ts、task-finalizer/task-finalizer-api.ts、human-gates/human-gates-api.ts、invite-acceptance/invite-acceptance-api.ts、runner-settings/runner-settings-api.tsも確認した。いずれもweb src/app配下。各画面の全操作・payloadについての完全な対応表は未作成。
- 報告（未検証）: 共有Protocolの固定参照はcontrol-plane package.jsonとweb package.jsonの両方で11c5bc6ea5aac5b6b335536417daa01259e966be。Webのランタイム参照はsrc/app/request-contract-approval-api.tsのparseRepositoryScopeAssessments、src/app/request-impact-analysis-api.tsのparseRepositoryScopePath、src/app/project-settings/project-settings-api.tsの削除要求作成・確認結果parserおよびoperation定数。src/browser/api-client.tsのInternalApiRequest/Responseは型のみのimport。
- 報告（未検証）: Control Plane固有payloadの例はcontrol-plane src/app/api/projects/[projectId]/settings/route-input.tsの設定mutationとrequests/route-input.tsの作成body。同じ境界で共通IDやrestore generationのparserも使用する。非HTTP境界の例はsrc/control-server/task-assignment/queue/queue-repository.tsのqueueとdigest、src/control-server/persistence/generation-fence.tsのgeneration fence、src/control-server/backup/backup-restore.tsの復元、src/control-server/persistence/task-contract-repository-mapping.tsのvalidateTaskContract。これらは主要例であり全契約の一覧ではない。
- 報告（未検証）: 既存ケースの再利用候補: 認証・sessionはcontrol-plane tests/integration/auth-security.test.ts、application-session.test.ts、github-oauth.test.ts、tests/unit/auth-browser-boundary.test.ts。待機・再送・競合はtests/integration/awop-06-06-waiting-lease-release.test.ts、awop-06-02-claim-reservation-transaction.test.ts、awop-06-03-same-task-concurrency.test.ts、tests/unit/awop-10-07-r1-retry-stale-counter-aggregation.test.ts。バックアップ・復元はtests/integration/awop-10-03-c0-backup-generation.test.ts、awop-10-03-c1-backup-retention-integrity.test.ts、awop-10-04-c0-restore-generation-invalidation.test.ts。実行結果ではなく候補の所在を確認した。
- 報告（未検証）: 仕様上の注意: spec requirements/10-deployment-and-quality.mdとrequirements/13-decisions.mdは初期RuntimeをTypeScriptとし、Rust等への切替を第2フェーズ以降の性能測定に基づく判断としている。今回のC1〜C9・P3/P4の具体的な作業定義や、それらへの対応関係はこの記述から導けない。

## Follow-up

- C1〜C9、P3/P4および必要なR作業の定義と、その参照を許可する読取範囲を提示してください。定義を確認後、各routeと内部契約を割り当てられます。
- Coordinator側でWebの各操作・payloadと非HTTP契約の残りを照合し、互換対象の完全性を確認してください。
