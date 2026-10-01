# AWOP-09-11-R7-C0: 画面の日本語・レイアウトと招待受諾の既存修正を確認

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 関連親チケット：AWOP-09-11-R7
- 依存：AWOP-09-11-R6、AWOP-02-10
- Execution Repository：awop-web
- Environment Profile：none
- Group Branch：delivery/awop-local-invite-ui-20261001
- Integration target：develop

## 目的

利用者は復元した未統合変更をPRにするよう依頼。通常Checkoutの既存変更をCoordinatorがWorker Worktreeへコピー済み。既存変更の要件整合・安全性・最小の検証を確認し、具体的な欠陥だけ直す。機能拡大・新たな実測／Staging条件は追加しない。

## Write Scope

- .gitignore
- src/app/globals.css
- src/app/human-gates/human-gates.module.css
- src/app/invite-acceptance/InviteAcceptance.tsx
- src/app/invite-acceptance/invite-acceptance-api.ts
- src/app/invite-acceptance/invite-acceptance-logic.ts
- src/app/invite-acceptance/invite-acceptance.module.css
- src/app/invites/[token]/page.tsx
- src/app/layout.tsx
- src/app/login/login-page.module.css
- src/app/project-dashboard/project-dashboard.module.css
- src/app/project-dashboard/project-dashboard.tsx
- src/app/project-entry/project-entry.module.css
- src/app/project-maps/project-maps.module.css
- src/app/project-maps/project-maps.tsx
- src/app/project-settings/project-settings-api.ts
- src/app/project-settings/project-settings-logic.ts
- src/app/project-settings/project-settings.module.css
- src/app/project-settings/project-settings.tsx
- src/app/request-center/request-center.module.css
- src/app/request-contract-approval.module.css
- src/app/runner-settings/runner-settings-logic.ts
- src/app/runner-settings/runner-settings.module.css
- src/app/task-finalizer/task-finalizer.module.css
- src/app/task-workflow-graph/task-workflow-graph.module.css
- src/browser/api-client.ts
- src/components/ui/badge.tsx
- tests/invite-acceptance/api.test.ts
- tests/invite-acceptance/render.integration.test.ts
- tests/preview/browser-smoke.ts
- tests/preview/fixtures.ts
- tests/project-dashboard/login-page.render.integration.test.ts
- tests/project-dashboard/render.integration.test.tsx
- tests/project-settings/api.test.ts
- tests/project-settings/render.integration.test.ts
- tests/project-shell-data.test.ts
- tests/runner-settings/logic.test.ts

## 受け入れ条件

- [x] 既存差分がrequirements/02-project-access.mdの招待・認可境界と現行UI契約に整合
- [x] 招待画面の失敗Code・再試行・参加前Project非表示、既存削除機能と追加Role廃止を保持。設定画面41件とTypecheckはR6の同Snapshotで成功済み。未確認のinvite-acceptance API／Renderと必要なLintのみ確認。新しいTestを追加しない。
- [x] Scope外変更なし、失敗・Skipを成功扱いせず、必要なValidation結果を報告

## 制約

最小の局所確認を優先し、成功済み全体Test／Buildを繰り返さない。PR CIに全体回帰を委譲。設計の好みだけで変更・リファクタリングしない。意味のある不足がなければTest追加は不要。新規外部接続／Install／実Mail送信／Commit／Push／PR／正式Ticket・Summary編集は禁止。秘密値、Raw LogをReportへ含めない。必要なら既存Toolingで専用Test DBの隔離Schemaを用意し、終了後は今回のSchemaだけ削除して残存0を確認。Coordinatorが最終受入と通常PR作成を担当。

## Coordinator受入・PR引渡し

37 Pathの実差分とReportを確認。追加Role廃止に矛盾した旧表示文言だけをWorkerが修正し、招待画面20件・設定Render23件・Lint・diff checkが成功。R6の同Snapshotの型検査を再利用。Commit `c6ed65d` を[Web PR #27](https://github.com/awop-work/awop-web/pull/27)（develop、通常PR）へ提出。[CI Run 36823240983](https://github.com/awop-work/awop-web/actions/runs/36823240983)が成功。通常develop上の提出済み37 Pathの重複を取り除き、作業ツリーはclean。Merge／Deployは未実施。
