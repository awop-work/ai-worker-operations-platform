# AWOP-09-19-C19-R18-W: Web自己割当保存から受領の操作

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 所有Repository：awop-web
- Environment Profile：none
- 対応要件：requirements/06-task-assignment.md 9.1、AWOP-09-19-C19-R18
- 対応AC：自己割当・受領の明示操作と表示/エラー
- 依存：AWOP-09-19-C19-R18-C（attempt02でAPI固定。Mock契約で先行し、実接続は親の統合Gate）
- 開始Head：544e00fb234328ea9bb8a4deccbcb6a675408ffb

## 目的

Webで担当者を自分に設定して保存する操作から、追加のCLI操作なしで受領を完了する。

## Write Scope

- `dist/r18-self-receipt/`
- `src/app/project-dashboard/task-assignee.tsx`
- `src/app/project-dashboard/task-assignee-api.ts`
- `src/app/project-dashboard/project-dashboard.module.css`
- `tests/task-assignment/`
- `tests/project-dashboard/task-assignee-api.test.ts`
- `tests/project-dashboard/task-assignee.render.test.tsx`

## 方針

### 固定APIと先行条件

C attempt02の型/Route確認でAPIを固定。POST expectedVersion/assigneeUserIdは維持。既存TaskAssignmentViewにcurrentUserId:string、canReceiveSelf:boolean、receipt:null|{status:ACCEPTED|DUPLICATE,executionId:string}を追加。canReceiveSelfは操作可能状態/Roleのみであり、全受領条件の保証ではない。409拒否payloadはerror:TASK_ASSIGNMENT_RECEIPT_REJECTED、reasonCode:string、retryAt:string|null。その他既存errorを保つ。BrowserApiClientの失敗body保持方法を照合し、必要なら局所typed errorへ変換。受領拒否を単なるVersion競合として表示しない。固定Mockで先行実装し、実Server/Runner接続はC完了後に親で確認する。

Cの確定assignment APIへ接続する。本人を選択した保存は「受領して開始」等、受領・Runner実行を伴うとわかる文言にする。他人/未割当保存は「変更を保存」を維持。本人が既に担当者の未受領Taskも操作できる。表示やmount、選択変更だけで自動受領しない。受領成功後にTask正式状態を再取得し、拒否reasonと解除手順を表示する。送信中/二重操作/古い応答を既存境界で保護する。既存構造を保ち新しいtoolbar/デザイン体系を追加しない。

## 受け入れ条件

- [x] 自己割当保存が一つの受領操作になり、既に本人への割当でも未受領なら操作できる。
- [x] 他人/未割当は割当だけ。受領を伴うことを操作前に明示する。
- [x] 成功時に正式状態を更新し、失敗理由/解除手順を表示。拒否を保存成功と表示しない。
- [x] 初期表示/選択変更で受領しない、二重送信/遅延応答/権限喪失を確認。
- [x] typecheck・対象interaction/APIテスト・対象Lint・diff checkが成功。

## 対象外

Server/Runner/Protocol、Sidebar/Request/Impact、Ticket/Summary、Commit/Push/PR。

## attempt01回収と継続

実差分4 PathとReportを確認・回収。型検査、対象操作/API 5 pass、対象Lint/diff check成功。既存APIテスト3件中1件が固定API項目のない旧Mockで失敗。上記既存2 TestをScopeへ追加し、固定契約へ更新する。対応するrender compile/既存interactionも確認し、成功済みの無関係な全体検証を反復しない。

受領拒否の現在の表示はreasonCodeと一般的な再読み込み説明だけであり、ACの理由/解除手順が不足する。既知reasonCodeは利用者が理解できる日本語と具体的対処へ変換する（Runner未接続/利用不可ならRunner接続・設定・空き枠の確認、依存なら先行Task完了、Queue上限ならretryAtに従う等）。既存の理由表示を再利用できる場合は利用する。未知codeは安全な一般説明へfallbackし、codeを必要以上に長い表示として出さない。受付成功はRunnerの実処理開始を保証しないため、成功文言は「タスクを受領しました」など正式受領の事実を表示し、Task再取得で実行状態を確認する。二重送信/遅延応答の保護は維持する。

## 実行Context

Group ID：AWOP-09-19-C19-R18。Group Branch：coordination/web-self-receipt-20261008。Integration target：coordination/initial-analysis-progress-20261006のOwner Sessionと通常checkout。WorkerはOwner Sessionから `cd dist/r18-self-receipt` した専用linked worktreeだけを編集する。開始branch/headを確認し、元Sessionや通常checkoutのRequest/Impact/Sidebar差分を変更しない。既存node_modulesのread-onlyリンクは許可するが、リンク先の依存を変更しない。ReportのPathはGit root相対。

## Coordinator受入確認

attempt02の6 PathをReviewし、型検査・API/interaction9件・render4件・対象Lint/diff checkの成功Evidenceを確認。固定C APIと対応し、通常/Sessionへ同じ6 Pathを反映済み。他の未Commit Sourceを保持した。親の専用DB28件も成功。Evidenceはacceptance-artifacts/AWOP-09-19-C19-R18/database-verification.md。Commit/Pushなし。
