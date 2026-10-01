# AWOP-02-10-C1: 計画見直しの認可と永続Role廃止

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 関連親チケット：AWOP-02-10
- 依存：なし（親の承認済み変更を固定入力とする）
- Execution Repository：`awop-control-plane`
- Environment Profile：`none`
- Group：AWOP-02-10
- Integration target：develop
- Group Branch：coordination/awop-release-demo-20261001

## 目的

計画見直しの認可と永続Role廃止。親Ticketの変更契約を実装／要件へ反映する。

## Write Scope

- `src/control-server/authorization/`
- `src/control-server/request/request-production-composition.ts`
- `src/control-server/request/request-plan-control.ts`
- `src/control-server/request/request-initial-task-plan-context.ts`
- `src/app/api/projects/[projectId]/roles/assignments/`
- `prisma/migrations/`
- `tests/unit/`
- `tests/integration/`

## 作業

TASK_PLANNERの新規付与・Role Catalogを除去し、既存割当の前進Migrationを追加する。既存Migrationは編集しない。固定RoleのTASK_PLAN_REVIEWはAdmin／Memberの通常操作として扱い、対象Request／Task本人の境界はUse Caseで確認する。追加Role検査を外すだけで全Project参加者へ他人の見直しを開放しない。readとmutation双方、Web／Runnerの入口、計画見直しのApplyも追う。REQUEST_CREATORは維持。旧TASK_PLANNER入力は拒否。公開API／永続変更の必要性を限定して記録。Write Scopeの広いTest Directoryは対象のRole／Plan関連ケースだけ。

## 受け入れ条件

- [x] TASK_PLANNERを付与せず現行RequesterのRequest／full-Plan見直しが成立
- [x] 別人、別Project、Viewer、退会／失効、Version競合を拒否しContract再承認を保持
- [x] TASK_PLANNER付与を拒否しREQUEST_CREATOR割当を保持
- [x] 前進Migrationで旧Roleを廃止し対象DB Integrationが非Skip成功
- [x] 最小の関連Test、Typecheck、変更Path Lint、diff checkが成功

## 承認済み変更（2026-10-01）

利用者は「作業計画の見直し」を独立した追加権限で制御する必要がないとして、廃止を承認した。REQUEST_CREATOR（要件・仕様の作成）は残す。本人が担当するTaskの承認済みTask Contractの範囲内の計画見直しは通常の担当者権限に含める。Queue登録前で担当Taskが未成立の場合はRequest本人の見直しを扱う。他人のRequest／Taskをこの変更だけで編集可能にしない。作業範囲変更のRequester再承認、Project境界、ACTIVE Membership、Viewer拒否、Runner本人確認、Version／状態／競合検査は維持する。

既存要件がTASK_PLANNERを持つ別参加者による見直しを記載している点は、このユーザー決定で置き換える。既存の実装と承認済み契約から本人の判定データを確認し、Task Plan全体へ他人のTaskが混在する場合に担当者であることだけで全体変更を許可しない。必要な対象情報が既存Portにない場合は、欠ける型と呼出箇所をReportに具体化し、許可を広げて代替しない。

## 実行制約

Coordinatorが受入を担当する。新規依存取得、外部接続、Commit、Push、PR、Deploy、実利用者DB変更は禁止。既存の無関係な起動修正、R4／R5成果を保持する。実装・Reviewでは共通Workflowの該当Skillとchoose-effective-testsを使う。成功済み全体検証の反復を避け、今回の認可境界を直接確認する最小の検証を選ぶ。正式Ticket、Summary、Runtime割当情報はWorkerが変更しない。

## attempt-01復旧

HostがTEST_DATABASE_URLを引き継げず、Codex開始前に失敗した。Report回収済みで実差分なし。noneで実装・Unit検証を継続する。DB検証は既存ローカル環境のTEST_DATABASE_URLを内部だけで読み、loopback／awop_test／開発DBと別Identityを確認してから使う。秘密値をReport／Command文字列／Sourceへ転載しない。環境変数がない場合は具体的な接続条件だけを返し、DB Gateは未完了にする。Coordinatorが必要な安全な環境準備を行う。DB検証に成功するまではcompletedを返さない。

Coordinatorは通常Control Planeの既存.env／.env.localにTEST_DATABASE_URLが存在し、loopbackのawop_testを指すことを秘密値を出さずに確認した。Worker Worktreeにも既存.env／.env.localがある。Host Profileのnoneは専用DB不足ではなくHost親Processへの環境注入不足への対応。テストプロセス内で既存.env.localを読み、DATABASE_URLとのIdentity分離を確認して専用Testを実行する。対象DBの全体Resetは不要なため、既存Testの隔離Schema／Fixture方式を優先する。

## attempt-02 Review／retry

Reportを回収。Role除去、前進Migration、関連Unit 9件、Prisma Validate／Generate、変更Path Lint成功。未完了は専用DB Gate、既存固定Protocol Packageの生成物不整合、担当Task限定の見直し経路。

Coordinatorは制限外の接続でawop_testのDB名だけを確認し、接続成功した。DockerのローカルPostgreSQLはhealthy。通常sandboxでのPrisma接続失敗を環境欠如と扱わず、必要な検証Commandをescalationで実行する。専用awop_testの隔離Schema内だけを変更し、全DB resetはしない。既存固定dd240325のProtocol SourceにConversation／CLI Availability定義が存在することを確認したため、最新Version取得やlockfile変更は不要。既存Git Objectから固定Sourceの生成物をローカルで再構成して依存を整合し、生成物はCommitしない。

計画のRead権限をRequester／Assigneeに限定しTask一覧をfilterする変更は、今回の作成・見直し権限廃止に不要で、承認済みRequestのProject内公開／Task閲覧を狭めるため戻す。canReviewPlanのMutation可否だけを対象本人・状態で判定する。Read回帰は既存Caseの修正で確認し、重複Testは追加しない。

担当Task限定のMutationは現行full-Plan endpointが安全に対応できず、未完了のまま保持。新たな機能やWire Contractを本attemptで推測追加せず、既存SupervisorのTask再計画経路、必要な最小Contract／Source Path／認可・状態境界を調べてReportする。親の本人見直し条件を満たす最小Follow-upはCoordinatorがこのReportで確定する。

## 受入範囲の確定（利用者決定、2026-10-01）

利用者は「追加権限の廃止だけを今回完了する」を選択した。今回の受入はTASK_PLANNERの廃止、REQUEST_CREATORの維持、現行RequesterのRequest／full-Plan見直し経路の追加Role不要化、既存Project／Membership／Viewer／Contract再承認／Version検査までとする。担当Taskだけを指定してAIへ見直しを依頼する新しいMutation／通信経路はAWOP-02-11へ分離し、今回の完了Gateに含めない。full-Plan経路で割当済みTaskを扱えない点は安全な拒否として維持し、担当者専用機能の実装完了とは報告しない。

Coordinator検証：固定Protocolの生成物へSourceの実行時参照を補い、Repository既存のImport alias rewriteを実行。新しいawop_test隔離SchemaへMigration 59を含む前進Migrationが成功。C1／C15の実DB Integrationは4成功・0失敗・0Skip。今回のSchema残存0件。失敗した最初のIntegrationは生成物のImport解決エラーであり、成功扱いにはしていない。全DB Reset／開発DB Migrationは実施していない。

Coordinator追加検証：C16 Plan Route実DB Integrationは終了処理を含め3成功・0失敗・0Skip。Migration成功、今回の隔離Schema残存0件を確認。実行準備として既存DB管理Scriptを生成し、製品Sourceは変更していない。C1／C15の4件と合わせて実DB検証7件が成功。開発DB・StagingにはMigrationを適用していない。

## 最終Report確認

今回は追加権限廃止だけであり、新しいTask指定MutationはAWOP-02-11（BACKLOG）へ分離済み。Coordinatorが不足DB Gateを完了した。最終attemptは実差分と本Ticketの受入範囲・記録済みEvidenceを読んでReportを更新するだけとする。Source／Test変更、DB操作、成功済みTestの再実行は不要。既存Unit12件、Typecheck／LintとCoordinator実DB7件のEvidenceを区別して記載し、残るScope内欠陥がなければcompletedを返す。

Coordinator最終差分Snapshot：12 Path、Path／内容SHA-256集約 `b61995b7e20c2856c882295f4123e22edcc3ddf48cc9f8eb2972b2bc0c727c3c`。対象Worker Worktreeで検証済み成果を保持。通常Web作業ツリーの別変更を上書きせず、Commit／Push／Deployは行っていない。

## Coordinator受入（2026-10-01）

attempt-04のcompleted Reportを回収し、既存12 Pathが変わっていないこと、廃止RoleのCatalog／入力拒否／前進Migration、Requester境界、Project内Plan Read維持を確認。関連Unit12件、Typecheck／Lint、専用DB7件、Migration、Schema残存0件、diff checkを受入Evidenceとする。担当Task指定の新機能は対象外。
