# test-case-audit2-cp-decision-answer-assignment-and-plan-route 実行Summary

- Task: test-case-audit2-cp-decision-answer-assignment-and-plan-route
- Worker: slot-2
- Attempt: 388c179c-748c-47c5-93bb-57a47e01d5d5
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:34:14.812Z

## 実行結果

固定HEAD e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の31宣言を判定した。30宣言は検証を残す。Plan GETの認可判定を扱う1宣言は、観測可能な結果の検証を統合した後に削除可能。調査は読み取りのみで、テストやDB操作は実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定された固定HEADと一致。
- CASE|tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts|50|残す|認証結果の識別子や世代が不正な場合に回答処理へ渡さない。欠落や不正値を受け入れると認証境界が曖昧になる|src/control-server/runner-transport/task-decision-answer.ts:40、src/app/api/runner/v1/tasks/decision/route-implementation.ts:88: principal投影の正常値と複数の不正値を検証。
- CASE|tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts|78|残す|Decision通知の操作・所有者・Task・Runner Session等が期待値と異なる場合に拒否する。誤った通知を回答対象に結び付ける回帰を検出する|src/control-server/persistence/task-decision-answer/notification.ts:49、src/control-server/runner-transport/task-transport.ts:3005: 各識別子とclientの不一致を個別に検証。
- CASE|tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts|96|残す|通知再送時に既存行の識別子・世代・選択肢が変わった場合、同一通知として受理せず重複作成もしない|src/control-server/persistence/task-decision-answer/repository.ts:213、src/control-server/runner-transport/task-transport.ts:3171: 78行は通知の入力照合であり、既存DB行との再送照合を代替しない。
- CASE|tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts|129|残す|回答受理時に操作・対象識別子とWAITING状態をRunner向け結果に投影する。結果の欠落や誤対応でクライアントが回答を正しく扱えなくなる|src/control-server/runner-transport/task-decision-answer.ts:60、src/app/api/runner/v1/tasks/decision/route-implementation.ts:88: mutationはスタブであり、自動再開しないことをDB状態まで実証するテストではない。
- CASE|tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts|163|残す|無効な選択肢の拒否を受理結果へ変換せず、理由と対象識別子を返す。誤変換は拒否を成功として扱わせる|src/control-server/runner-transport/task-decision-answer.ts:80、requirements/05-local-runner.md:153: 受理結果を扱う129行とは異なる分岐。
- CASE|tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts|192|残す|回答要求のRunner、Session、Restore Generationを認証に渡す。異なるSessionや復元前の認証を使う回帰を防ぐ|src/app/api/runner/v1/tasks/decision/route-implementation.ts:67、src/app/api/runner/v1/tasks/decision/route.ts:26: HTTP入口から認証引数と成功応答を確認。
- CASE|tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts|229|残す|不正入力と認証サービス例外をそれぞれ400と503で閉じる。障害を成功応答として扱う回帰を検出する|src/app/api/runner/v1/tasks/decision/route-implementation.ts:53、src/app/api/runner/v1/tasks/decision/route-implementation.ts:93: 259行の認証結果nullとは異なる例外経路。
- CASE|tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts|259|残す|認証がnullを返す場合は401とし、回答mutationを呼ばない。未認証の回答を防ぐ|src/app/api/runner/v1/tasks/decision/route-implementation.ts:73、tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts:268: HTTP応答と副作用の不在を検証。
- CASE|tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts|273|残す|不正principalまたは不正な結果IDで503を返す。前者ではmutationを呼ばず、後者では呼び出し後の応答生成失敗を表す|src/control-server/runner-transport/task-decision-answer.ts:120、src/app/api/runner/v1/tasks/decision/route-implementation.ts:93: 二つの失敗地点と呼び出し回数を区別。
- CASE|tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts|298|残す|同一Session再開は回答済みDecisionに限定し、未回答や別の待機理由では拒否する。未回答の作業が再開される回帰を検出する|src/control-server/task-assignment/queue/waiting-resume.ts:130、src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts:564: 348行のExecution検証とは別の受領判定経路。
- CASE|tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts|348|残す|Execution再開検証で回答済み同一Sessionを許し、未回答を拒否する。受領判定だけを通してもExecution検証が拒否または誤許可する故障を検出する|src/control-server/workflow/execution-validity.ts:928、src/control-server/workflow/execution-management-read.ts:402: 正常な識別子一式を前提に回答済みフラグの差を確認。
- CASE|tests/task-assignment/manual-assignment.test.ts|38|残す|他Memberへの割当、解除、古いVersionの拒否とAuditを実DBで確認する。担当の誤更新や競合時の余分な監査を検出する|requirements/06-task-assignment.md:35、src/control-server/persistence/task-assignee-repository.ts:277、tests/task-assignment/manual-assignment.test.ts:38: DB integration。未設定時はskip。
- CASE|tests/task-assignment/manual-assignment.test.ts|58|残す|Viewer、脱退Member、対象外の割当先、失効Sessionを拒否し、TaskとAuditを変更しない。認可失効後の更新を防ぐ|requirements/06-task-assignment.md:35、requirements/06-task-assignment.md:37、tests/task-assignment/manual-assignment.test.ts:58: 実DBでMembershipとSessionの状態を変更して確認。
- CASE|tests/task-assignment/manual-assignment.test.ts|78|残す|同じVersionへの並行担当変更は一方だけ成立しAuditも一件とする。二重成功や監査重複を検出する|src/control-server/persistence/task-assignee-repository.ts:236、tests/task-assignment/manual-assignment.test.ts:78: 38行の逐次stale更新は同時競合を代替しない。
- CASE|tests/task-assignment/manual-assignment.test.ts|111|残す|未送信の受領を担当変更時に解除し、旧CommandとExecutionを無効化、Claim等を解放してQueue順を戻す。旧担当の実行やリソース保持を防ぐ|requirements/06-task-assignment.md:37、src/control-server/persistence/task-assignee-repository.ts:144、tests/task-assignment/manual-assignment.test.ts:111: 複数の永続行、履歴、Auditを実DBで確認。
- CASE|tests/task-assignment/manual-assignment.test.ts|132|残す|未開始IMPLEMENT Workflow受領の担当変更時、READYへの復帰と内部工程のクリアを確認する。旧工程を残したまま新担当へ渡す回帰を検出する|src/control-server/persistence/task-assignee-repository.ts:48、src/control-server/persistence/task-assignee-repository.ts:298、tests/task-assignment/manual-assignment.test.ts:132: 111行の工程nullの受領とは異なる分岐。
- CASE|tests/task-assignment/manual-assignment.test.ts|147|残す|EXPLOREとEXPLORINGの組を未開始受領として解除する。IMPLEMENT専用判定への回帰では調査Taskを再割当できなくなる|src/control-server/persistence/task-assignee-repository.ts:48、tests/task-assignment/manual-assignment.test.ts:147: 132行のIMPLEMENTINGとは別のtaskKind分岐。
- CASE|tests/task-assignment/manual-assignment.test.ts|157|残す|TaskとExecutionの工程不一致または進行済み工程では担当変更を拒否する。進行中の作業を誤って解除する回帰を検出する|src/control-server/persistence/task-assignee-repository.ts:48、src/control-server/persistence/task-assignee-repository.ts:98、tests/task-assignment/manual-assignment.test.ts:157: Command送信状態だけを変える170行とは異なる拒否条件。
- CASE|tests/task-assignment/manual-assignment.test.ts|170|残す|指示送信済みまたはExecution実行中なら受領と担当を保持する。既に動くRunnerと新担当の二重作業を防ぐ|requirements/06-task-assignment.md:37、src/control-server/persistence/task-assignee-repository.ts:57、tests/task-assignment/manual-assignment.test.ts:170: 送信済みとRUNNINGの両条件を個別に検証。
- CASE|tests/task-assignment/manual-assignment.test.ts|184|残す|担当変更と指示送信が競合したとき、一方だけが成立し対応するCommand・Claim・担当状態を保つ|requirements/06-task-assignment.md:37、src/control-server/persistence/task-assignee-repository.ts:144、tests/task-assignment/manual-assignment.test.ts:184: 170行の逐次拒否は実DB競合を代替しない。
- CASE|tests/task-assignment/manual-assignment.test.ts|206|残す|受領解除後のAudit書込みが失敗した場合、担当と関連受領行の変更をTransactionで戻す。部分解除と監査欠落を防ぐ|src/control-server/persistence/task-assignee-repository.ts:236、src/control-server/persistence/task-assignee-repository.ts:304、tests/task-assignment/manual-assignment.test.ts:206: 実DBで後段失敗を起こすrollback検証。
- CASE|tests/unit/awop-09-21-c16-plan-route.test.ts|122|残す|Plan中の公開Task状態を許可し、内部状態や不正値を投影しない。利用者向け状態の契約破損や内部状態露出を防ぐ|src/app/api/projects/[projectId]/requests/[requestId]/plan/route-serialization.ts:76、requirements/04-workflow.md:65: 262行はREADYのみで他状態と不正値を代替しない。
- CASE|tests/unit/awop-09-21-c16-plan-route.test.ts|262|残す|承認済み未割当PlanをGETしたRequesterに公開Planとreview可否を返す。正常な画面表示や相談入口が壊れる回帰を検出する|src/app/api/projects/[projectId]/requests/[requestId]/plan/route-implementation.ts:129、requirements/03-request-contract.md:96: HTTP結果の形と利用者向けTask状態を確認。
- CASE|tests/unit/awop-09-21-c16-plan-route.test.ts|294|残す|Plan未作成はnullの正常応答、永続化読取失敗は503と区別する。障害を未作成と誤認させない|src/app/api/projects/[projectId]/requests/[requestId]/plan/route-implementation.ts:129、src/control-server/request/request-plan-control.ts:2009: 正常な空結果と例外のHTTP契約を比較。
- CASE|tests/unit/awop-09-21-c16-plan-route.test.ts|312|残す|異なるProjectやRequestのPlan、不正なTask情報を返された場合、部分Planを漏らさず409または503を返す|src/app/api/projects/[projectId]/requests/[requestId]/plan/route-implementation.ts:137、src/app/api/projects/[projectId]/requests/[requestId]/plan/route-serialization.ts:142: 通常の正常値を確認する262行では代替できない。
- CASE|tests/unit/awop-09-21-c16-plan-route.test.ts|334|残す|Requesterの相談本文を対象Planとrevisionに結び付けて送信し、Planを直接変更せず、同じ操作の再送で二重送信しない|requirements/03-request-contract.md:96、src/control-server/request/request-plan-control.ts:2056、tests/unit/awop-09-21-c16-plan-route.test.ts:334: HTTP応答、Runner command、再送を確認。
- CASE|tests/unit/awop-09-21-c16-plan-route.test.ts|387|残す|Plan相談の保存時に実際のRunner、Session、Restore Generationを関連付ける。古いSessionの結果を別操作へ結び付ける危険を抑える|src/control-server/request/request-plan-control.ts:518、tests/unit/awop-09-21-c16-plan-route.test.ts:387: 334行は送信内容を確認するが保存bindingは確認しない。
- CASE|tests/unit/awop-09-21-c16-plan-route.test.ts|418|残す|古いPlan Version、別ユーザー、オフラインRunnerをそれぞれ拒否または待機とし、オフライン時に送信しない。古い計画の変更や不在Runnerへの誤送信を防ぐ|requirements/03-request-contract.md:96、src/control-server/request/request-plan-control.ts:1196、src/control-server/request/request-plan-control.ts:2056: HTTP経由で三つの到達条件を確認。
- CASE|tests/unit/awop-09-21-c16-plan-route.test.ts|452|残す|Project閲覧者がPlan相談権限を持たない場合でもPlanを読め、review可否はfalseとなる。閲覧と変更権限の混同を防ぐ|src/control-server/request/request-plan-control.ts:2017、src/app/api/projects/[projectId]/requests/[requestId]/plan/route-implementation.ts:144: 認可拒否時の公開HTTP応答を検証。
- CASE|tests/unit/awop-09-21-c16-plan-route.test.ts|474|統合後削除可|認可結果が別ユーザー・別Project・別操作または例外の場合にreview不可、正しい結果では可能であることは必要。Proxyによるプロパティ読取順自体は利用者が観測する契約ではない|tests/unit/awop-09-21-c16-plan-route.test.ts:467、tests/unit/awop-09-21-c16-plan-route.test.ts:452、src/control-server/request/request-plan-control.ts:2022: 削除前に452行付近へ別ユーザー・別Project・別操作・認可例外・正しい認可それぞれのcanReviewPlanとPlan可読性、送信なしの検証を移す。現452行だけでは代替不足。
- CASE|tests/unit/awop-09-21-c16-plan-route.test.ts|508|残す|Project非参加者には404を返し、Planや承認済みRequestを読み出さない。Project境界外への情報漏えいを防ぐ|src/app/api/projects/[projectId]/requests/[requestId]/plan/route-implementation.ts:39、tests/unit/awop-09-21-c16-plan-route.test.ts:508: 452行はProject閲覧可能な利用者のreview権限を扱うため代替しない。

## Findings

- 報告（未検証）: 実DBの担当者変更テストは tests/task-assignment/manual-assignment.test.ts:14 で RUN_DATABASE_INTEGRATION により有効化される。通常のCI設定には無効化された実行があるため、skipを実DB検証の成功と扱えない（.github/workflows/ci.yml:35）。
- 報告（未検証）: Decision回答の統合テストには正規通知から同一Sessionでの明示再開、および別ユーザー・古いSessionの拒否がある（tests/integration/awop-09-22-c5-d1/task-decision-answer.test.ts:1522、:1836）。今回の個別境界テストを削除できるほど各入力とHTTP分岐の代替を確認したものではない。

## Follow-up

- なし
