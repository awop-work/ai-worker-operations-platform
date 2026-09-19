# AWOP-09-03: Project DashboardとTask画面

- 状態：DONE
- 優先度：P0
- 見積もり：14人日（C0〜C2。追補は別計上）
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.2、[13](../../../requirements/13-decisions.md) B-03
- 対応AC：AC-03、AC-04、AC-07、AC-08、AC-14、AC-18
- 依存：AWOP-09-01、AWOP-03〜AWOP-08のRead Model、B-03

## 目的

利用者がTaskの状態、担当、待機理由、次の操作を一画面から判断できるようにする。

## 対象

- [x] Project一覧、Task Board、Task Detailを実装する
- [x] 表示状態、内部工程、Task Group、依存、Queue順、競合を表示する
- [x] Runner、Human Gate、再開可否、Cancelの操作状態を表示する
- [x] B-03のCancel後処理失敗では安全な理由Code、attempt数、最終試行日時、Task ID、Runner表示名と固定Titleを表示する

## 対象外

- 進捗率
- Task状態や受領可否のDomain判定

## 受け入れ条件

- [x] WAITINGに理由、次の操作者、解除手順を表示する
- [x] disabled操作に競合相手または不足条件を表示する
- [x] 権限のない操作と他ProjectのTaskを表示しない
- [x] B-03の失敗画面は「再試行」「手順を表示」だけを提供し、全段階完了まで新しいTask受領とAVAILABLE遷移を表示しない

## 検証

- [x] Role別Component Test
- [x] Task状態ごとの表示Test
- [x] 再接続、再開可能、Cancel Reviewの画面Test
- [x] B-03のCancel後処理失敗、再試行、PAUSED、AVAILABLE復帰条件の画面Test

## 実装メモ

表示用の変換はRead Modelへ寄せ、画面内でWorkflow規則を再実装しない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-03-C0](./AWOP-09-03-C0-project-task-read-ui.md) | 5 | AWOP-09-01、Read Model | DONE |
| [AWOP-09-03-C1](./AWOP-09-03-C1-waiting-actions-ui.md) | 5 | C0 | DONE |
| [AWOP-09-03-C2](./AWOP-09-03-C2-dashboard-role-state-tests.md) | 4 | C0、C1 | DONE |
| [AWOP-09-03-C0-I2](./AWOP-09-03-C0-I2-task-group-display-read-binding.md) | 4（追補） | AWOP-06-04、AWOP-09-01 | DONE |
| [AWOP-09-03-C0-I3](./AWOP-09-03-C0-I3-operation-cancel-cleanup-read.md) | 5（追補） | AWOP-05-09、AWOP-07-11、AWOP-09-01、AWOP-09-02 | DONE |
| [AWOP-09-03-C0-I4](./AWOP-09-03-C0-I4-task-group-display-producer.md) | 4（追補） | AWOP-04-03、AWOP-04-04-D1、AWOP-06-04、AWOP-09-01、I2の固定binding契約 | DONE |
| [AWOP-09-03-C0-I5](./AWOP-09-03-C0-I5-task-group-production-creation.md) | 4（追補） | AWOP-04-03、AWOP-04-04-D1、AWOP-06-04、AWOP-09-01、I2／I4の固定契約 | DONE |

合計14人日はC0〜C2の基底計画である。C0-I1〜I7の追補24人日を別計上し、追補の順序は`C0-I2 ∥ C0-I3 ∥ C0-I4 → C0-I5 → C0-I6 → C0-I7 → C0-I1再確認 → C0 → C1 → C2 → 親`とする。Workflow規則はRead Model／Domainを正本とする。

### C0 Integration Follow-up

| 追補 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-03-C0-I1](./AWOP-09-03-C0-I1-project-dashboard-read-projection.md) | 5（C0と重複計上しない） | AWOP-09-01、既存Read Model | DONE |
| [AWOP-09-03-C0-I2](./AWOP-09-03-C0-I2-task-group-display-read-binding.md) | 4（C0と重複計上しない） | AWOP-06-04、AWOP-09-01 | DONE |
| [AWOP-09-03-C0-I3](./AWOP-09-03-C0-I3-operation-cancel-cleanup-read.md) | 5（C0と重複計上しない） | AWOP-05-09、AWOP-07-11、AWOP-09-01、AWOP-09-02 | DONE |
| [AWOP-09-03-C0-I4](./AWOP-09-03-C0-I4-task-group-display-producer.md) | 4（C0／I2と重複計上しない） | AWOP-04-03、AWOP-04-04-D1、AWOP-06-04、AWOP-09-01、I2の固定binding契約 | DONE |
| [AWOP-09-03-C0-I5](./AWOP-09-03-C0-I5-task-group-production-creation.md) | 4（C0と重複計上しない） | AWOP-04-03、AWOP-04-04-D1、AWOP-06-04、AWOP-09-01、I2／I4 | DONE |
| [AWOP-09-03-C0-I6](./AWOP-09-03-C0-I6-dashboard-build-module-resolution.md) | 1（C0と重複計上しない） | I2〜I5 | DONE |
| [AWOP-09-03-C0-I7](./AWOP-09-03-C0-I7-dashboard-build-transitive-module-resolution.md) | 1（C0と重複計上しない） | I6 | DONE |

I1はC0のWeb実装を再実装せず、現行Control Planeに不足しているProject一覧／Dashboard／Task DetailのRead-only API Projectionだけを補う。I2はTask Group表示binding、I3はOperation／Cancel後処理Read、I4はTask Group表示bindingのProduction producer接続を補う。I2／I3／I4受入後にI1をLive APIと既存Web adapterで再確認し、C0の受入後にC1→C2を開始する。

## Coordinator最終受入（2026-09-20）

- C0と追補I1〜I7を受入し、Project一覧／Dashboard／Task DetailのSession・Project Scope付きRead API、Task Group表示、operation／cancel-cleanup投影、Production Build import境界を確認した。専用`awop_test`のI1 Integrationとmandatory AWOP-02-08 DB gateはいずれも1/1 pass、fail／skipなしである。
- C1でWAITING理由・次の操作者・解除条件・再開予定、Runner／Human Gate、server-owned操作状態とdisabled理由、B-03固定Title・PAUSED／AVAILABLE復帰条件・限定操作を表示した。
- C2でRole／7状態／再接続／再開拒否／Cancel Review／B-03／Project越境をRead Model境界10件と実SSR UI 4件（skipなし）で検証した。Test harnessはTypeScript／TSX sourceだけをCommitし、生成JavaScriptはEvidence用出力に限定した。
- Control Plane PR #57 Head `9b7704b`とWeb PR #7 Head `31c3947`はともにMERGEABLEでrequired CIが成功した。実差分、AC、DB／UI Evidence、Typecheck／Lint／Build／CIを突合し、C0／C1／C2と親AWOP-09-03を`DONE`として最終受入した。PRのmergeは行っていない。

## Coordinator追補進捗（2026-09-18）

- I2はMigration index名修正を含む最終Control Plane head `b122526`で、専用`awop_test` 2/2 pass、Prisma baseline比較、対象Validation、PR #57 CI run `35303571519`の全Gate成功を確認し`DONE`として受入した。I3／I4も先行受入済みである。
- I5は同一Production Task Group creation境界の最終ReportをWorker-2へDispatch中であり、専用DB 5/5の既存EvidenceとPR #57 CIを引き継いで受入判定する。I5受入までC0-I1 retryとC0／C1／C2は開始しない。

## Coordinator追補進捗（2026-09-18、I5受入後）

- I5は専用`awop_test` 5/5 pass、I5 Unit 9/9、対象Validation、PR #57 CI run `35303571519`成功、Traceability突合を完了し`DONE`として受入した。I2／I3／I4／I5のControl Plane追補が揃った。
- C0-I1は開始ゲートを再確認して`READY`へ昇格した。I1受入後に既存Web C0を再確認し、C1→C2→親の順で進める。親`AWOP-09-03`とPR #57は引き続き受入前／Merge保留である。

## Coordinator Dispatch（2026-09-18、C0-I1 attempt-03）

- I2／I3／I4／I5の受入を確認し、C0-I1を`READY`から`IN_PROGRESS`へ遷移させ、`none`／`control-plane`でWorker-2へDispatchした。I1は既存Web C0と同じ親PR単位で受入するControl Plane API／Read projection境界を所有する。
- I1のReport、専用DB／否定系Evidence、対象Validation、PR #57 CIとTraceabilityの突合が終わるまでC0 Web、C1、C2、親AWOP-09-03は完了扱いにしない。

## Coordinator Report回収・再試行（2026-09-18、C0-I1 attempt-03〜attempt-05）

- C0-I1 attempt-03のReportを回収した。Worker局所Validationは成功し、Coordinatorが同じ最終Snapshotで専用`awop_test` Integration 1/1 pass（skipなし）を確認したが、Worker outcomeは`partial`だったため受入していない。
- attempt-04は既存I1差分と局所Validationを再確認したが、Worker環境のDB未提供で`partial`となった。Coordinatorの同一Snapshot DB Evidenceは維持されているため、業務Blockerには分類していない。
- C0-I1は`IN_PROGRESS`を維持し、同じWrite Scopeでattempt-05を`none`／`control-plane`としてWorker-2へ再Dispatchした。I1のReport、実差分、親PR #57の変更後CI、Traceabilityを確認するまでC0 Web、C1／C2、親AWOP-09-03は完了扱いにしない。

- attempt-05はI1の9 Pathと局所Validationを再確認し、Coordinatorの専用`awop_test` 1/1 passを既存Evidenceとして引き継いだ。I1差分を親PR #57へCommit `6966d11`で統合・Pushし、変更後CI Run `35308971867`が完了するまでI1、C0 Web、C1／C2、親を受入しない。

## Coordinator開始記録（2026-09-16）

- `AWOP-09-01`、必要な03〜08のRead Model／Contract、承認済みB-03、C0の非重複Web Write Scopeを確認した。
- C0をREADY化してWorker-2へ`none`／`web`でDispatchし、C0と親をIN_PROGRESSとした。C1／C2はC0受入後までTODOのまま保持する。
- 親Ticketは直接Dispatchせず、C0〜C2の受入後に親のACとB-03表示Gateを確認する。

## C0 Integration Follow-up（2026-09-16）

- C0のWorker-2 attempt-01はWebのProject一覧、Dashboard／Task Board、Task Detailと安全なParse／Scope確認を実装し、対象Typecheck／Lint／Test／Buildを成功させた。一方、現行Control Planeに`/api/projects`、`/api/projects/:projectId/dashboard`、`/api/projects/:projectId/tasks/:taskId`がなく、Live API受入は未完了である。
- [AWOP-09-03-C0-I1](./AWOP-09-03-C0-I1-project-dashboard-read-projection.md)をControl Plane所有の最小Integration Follow-upとして追加した。I1はC0のWeb差分を変更せず、C0の完了前提となるRead-only API Projectionを実装する。
- I1受入までC0と親の完了判定を進めず、C1／C2もC0受入後までTODOのまま保持する。I1の専用DB Integrationが未実行またはskipの場合は成功Evidenceに繰り上げない。

## I1 再試行記録（2026-09-16）

- attempt-01の`partial` Reportを回収した。Project一覧／Dashboard／Task DetailのRead-only API、Session／Project Scope、Fail-closed serializer、専用Unitは成果として確認したが、専用`awop_test` Integrationが1件skipで、TaskGroup表示名およびoperation／cancel-cleanupのRead境界にも未確認事項が残った。
- I1は`IN_PROGRESS`を維持し、`none`／`control-plane`で同一Ticketを再Dispatchする。Integration skipや既存差分によるWrite Scope外の全体TypeScript／Lint失敗は、`BLOCKED`や`DONE`の根拠にしない。
- attempt-02も`partial`で回収した。Coordinator側の専用`awop_test` Integrationは1 passed／0 failed／0 skippedまで補完できたが、TaskGroup表示名およびoperation／cancel-cleanupの既存Read境界は未提供のため、I1と親は`DONE`にしない。
- 不足するoperation／cancel-cleanupの上流依存を解放するため、`AWOP-04-06-D0`を`none`／`control-plane`でWorker-2へDispatchした。I1の同一内容retryやC1／C2の先行Dispatchは、必要なRead境界が揃うまで行わない。

## Coordinator親PR再編成（2026-09-17）

- 親チケットごとに単一PRとする方針に合わせ、09-03 Webの8ファイルを[PR #7](https://github.com/awop-work/awop-web/pull/7)へ集約した。PR #7のHeadは`56ef36b`で、09-04親Branchを基底とするが、PR差分には09-03のDashboard Fileだけを含めている。
- 旧09-03 C0単独PR #6はPR #7へ移行済みとしてCloseした。Branch／Commitは削除していない。C0／I1の不足Read境界、C1／C2の未着手、親Acceptance未完了は変更しない。

## Read境界追補分解（2026-09-17）

- C0-I1の専用`awop_test` Integrationは1 passed／0 failed／0 skippedまで補完済みだが、Task Group表示名とoperation／cancel-cleanupのserver-owned Read境界が未提供である。この不足はAWOP-04-06-D0〜D2の完了（Validation Command／Result契約）では解消しない。
- 不足を同じC0-I1へ混ぜず、Task Group表示bindingをC0-I2、Operation／Cancel後処理の安全なRead projectionをC0-I3へ分離した。I2は必要な最小Task Group表示bindingのSchema／Migrationを所有し、I3は既存のAWOP-05-09／AWOP-07-11／AWOP-09-02のdurable observationを読むRead adapterだけを所有する。両TicketのWrite Scopeは非重複で、Control ServerからGitHub／Providerへ直接接続しない。
- I2とI3を受入するまでC0-I1のretry、C0のLive API受入、C1／C2のDispatchは行わない。親AWOP-09-03は`IN_PROGRESS`を保持し、追補の実差分、専用DB Integration、Typecheck／Lint／CI／Traceability Evidenceが揃うまで完了扱いにしない。

## Coordinator親Control Plane PR準備（2026-09-18）

- I2／I3／I4の受入済み差分と、I5の受入前実差分を、他Ticketの共有Worktree差分から分離して親単位のControl Plane Branchへ統合した。対象はI2／I3／I4／I5の22 Pathだけで、C0-I1のHTTP Route／serializer、Web、Runner／Transport、無関係な07-11／07-12／01-06差分は含めていない。
- 親Control Plane PR [#57](https://github.com/awop-work/awop-control-plane/pull/57)（`8f0c4ac`）を作成した。PRは受入の代替ではなく、I5のrequired CI gate、C0-I1の再確認、C0→C1→C2、親ACの最終受入が完了するまで親Ticketを`IN_PROGRESS`のまま保持する。

## Coordinator継続進捗（2026-09-18、C0-I1 attempt-08後）

- C0-I1のattempt-08を回収した。I1の9 Path、compiled Unit 6/6、Typecheck、Lint、`db:validate`、差分検査を確認し、Coordinator専用`awop_test` Integration 1/1 pass、0 fail、0 skipを同じ最終Snapshotで補完した。
- I1の追加差分はControl Plane親PR #57へCommit `6ad4da8`、`7351bf9`として統合・Push済みで、PR Headは`7351bf9`である。required CIがgreenになるまでI1、C0、C1、C2、親を受入しない。
- C0／C1／C2はI1のCI受入後に順次進める。親AWOP-09-03は`IN_PROGRESS`を維持し、親PR #57（Control Plane）とPR #7（Web）の実差分、AC、専用DB／UI Evidence、Typecheck／Lint／CI、Traceabilityを揃えてから完了判定する。

## Coordinator CI保留（2026-09-18、PR #57 Head 7351bf9）

- PR #57のrequired CIはArchitecture、file-size、Lint、Typecheck、全体Unit（fail 0）まで成功したが、`build:web`のNext.js/Turbopack内部エラーで失敗した。失敗Jobの再実行でも同じ`there must be a path to a root`が再現したため、I1の実差分・専用DB Evidenceが揃っていても受入条件のCI gateは未達である。
- I1、C0、C1、C2、親AWOP-09-03、PR #57／#7をMerge可能・完了とは扱わない。CI原因に対するTicket内のWorker修正またはrequired CI greenを確認後、I1から順に実差分、AC、専用DB／UI Evidence、Traceabilityを再突合する。

## Coordinator追補Dispatch（2026-09-17）

- 依存、固定Response契約、Runner／Transport境界、相互に非重複なWrite Scopeを再確認し、C0-I2とC0-I3を`READY`へ昇格した。
- `none`／`control-plane`でC0-I2をWorker-2のattempt-01、C0-I3をWorker-3のattempt-01へDispatchし、両Ticketを`IN_PROGRESS`とした。専用`awop_test` DB IntegrationはCoordinatorが各Ticketの同一Snapshotで確認する。
- I2／I3の受入前にC0-I1をretryせず、Worker Host／Transportの`UNAVAILABLE`表示だけではTicketを`BLOCKED`へ変更しない。部分成果または実行事故は同じTicketの`IN_PROGRESS`から継続する。
