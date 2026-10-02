# AWOP-09-22-C5-D1: Task実行中の追加判断回答と再開を接続する

- 状態：DONE
- 親：AWOP-09-22-C5
- 所有Repository：awop-control-plane
- 優先度：P0
- 見積もり：2人日
- 依存：AWOP-09-22-C5-D0（DONE）、C5-D2（DONE、共有回答契約）
- 対応要件：requirements/05-local-runner.md §11、requirements/06-task-assignment.md 再開

## 目的

既存要件の担当者CLIへの追加判断通知、明示判断と正式Task再開を成立させる。承認済みRequestの非公開conversation APIをTask判断回答へ流用しない。新しい承認種別・設定・自動許可は追加しない。

## Write Scope

- `src/control-server/runner-transport/`（既存Task判断回答の認証・接続のみ）
- `src/control-server/task-assignment/`（判断待ちの回答・再開条件とSession照合のみ）
- `src/control-server/persistence/task-decision-answer/`（必要な判断・回答の永続化のみ）
- `prisma/schema.prisma`（同永続化のみ、既存差分保護）
- `prisma/migrations/`（同永続化に必要な最小Migrationのみ）
- `package.json`（承認済みローカルProtocol配布物の利用のみ）
- `package-lock.json`（同依存固定のみ）
- `src/control-server/workflow/execution-management-read.ts`（同再開条件のみ）
- `src/control-server/workflow/execution-management-contract.ts`（同再開条件の内部型のみ）
- `src/control-server/workflow/execution-validity.ts`（回答済みDecisionの同Session再開を実identityで検証する最小条件のみ）
- `src/app/api/runner/v1/tasks/`（同正式HTTP接続が必要な場合のみ）
- `tests/unit/awop-09-22-c5-d1/`
- `tests/unit/awop-09-22-c5-d1.test.ts`（既存のflat unit-test compilerへ接続する参照のみ）
- `tests/integration/awop-09-22-c5-d1/`

## 受け入れ条件

- [x] 既存要件・正式契約から追加判断のproducer／回答consumer／永続状態／再開条件を追跡し、欠落と最小接続を具体化する
- [x] 本人の認証済みSessionで未解決のTask判断へ明示回答でき、無回答・拒否を許可へ変換しない
- [x] 回答・再送・古いExecution／Session・他者・越境を照合し、正式状態に反映する
- [x] 正式再開を同じ対話Sessionから要求できる条件と、切断後の新Session条件を既存要件どおり区別する
- [x] 専用DBで通知→判断待ち→回答→再開と必要な拒否／再送をまとめて確認する
- [x] Requestの非公開会話・Git操作・Provider認証と他者差分を保持する

## Coordinator Handoff

C5 attempt23では追加判断イベントをANSWER待ちへ投影する一方、Task担当者の回答口が見つからず、resumeは未解決clarifying questionとSession照合で拒否する。cli-task-receipt-production.tsのresumeは同Sessionを無条件SESSION_STALEにしている。まず事実と既存要件を照合し、誤ったHarness前提と製品不足を区別する。STARTINGからRUNNINGへの本番接続が存在するかも追跡し、Fixture直接変更を本番成功としない。

標準Control Planeの既存09-21／22差分は保持。Commit・Branch変更・stash・GitHub操作はしない。Runner Harnessは別Worker所有で読取のみ。Protocol変更が必要なら仮の契約や非型付き入力を足さず、最小契約の入力／結果／拒否と所有境界を返す。既存正式envelopeのままで成立する範囲は実装を進める。

専用loopback awop_test・合成Fixture・既存Node24 Host手順と同範囲escalationは承認済み。dev DB／全体Schema reset禁止。秘密値・Raw Log・生HTTP本文をReportへ書かない。通常実行エラーは同attemptで修正し、部分進捗だけで外部Blockerへ変更しない。

## READY確認

D0受入済み、対象要件・追加判断範囲・専用DBGate成立。通常Control PlaneにActive Workerなし、Runner C5とはWrite Scope非重複。公開依存取得・Pushは本Ticketでは行わない。

## attempt01回収

changed_pathsなしのblocked Reportをcollect。共有回答request/resultがない内部前提をC5-D2へ分離した。D1はIN_PROGRESSを保持し、契約受入後に再割当する。公開Protocol取得を前提にせず、永続ローカル配布実体で引き渡す。

## Protocolローカル引渡し準備

C5-D2 packageは仕様Repositoryの所定cacheに保管、checksumはD2 Ticket正本。受入後にローカル配布物から新しい `runner-api` exportを取得する。GitHub公開や追加依存取得は不要。提示済み選択肢と通知identityをServerが保存／照合し、回答と未回答の再開条件を接続するための最小永続化をScopeへ含めた。既存schema／migration差分を保持し、専用Test DBのみの検証、dev DB resetなし。ローカル絶対Pathやtarballを公開依存・Commitへ残さず、親PR準備時に公開Revisionへ固定する。

## 再割当確認

D2受入済み。永続package実体・checksum・公開APIのJS／型宣言を開始前にCoordinatorが再確認。ローカル利用は既存承認範囲、外部取得不要。本人・通知・提示済み選択肢・generation・未回答／拒否をServer側で照合し、同Session明示再開と切断復旧をまとめて実装検証する。

## 利用者のScope確認

追加判断を受領した同じCLIで本人が回答し、明示再開する欠落接続だけを補完する。新しい承認機能・Role・設定・自動許可・自動再開は追加しない。回答受付は回答受付、再開は既存の明示操作として保つ。DENYは許可にせず、要件にないTask自動取消しへも結び付けない。新しい永続modelは既存の正式保存先で不足する場合だけ最小で追加し、理由をReportへ示す。

## attempt02回収と専用DB確認

partial Reportをcollect。型検査・局所Unitは成功、受入は未完了。Coordinatorは既存Node24 Host手順で専用awop_testを確認し、Migration 00060のみが未適用だったため適用した。DB Test 2件はFixture cleanupの `project_automation_settings_project_id_fkey` 違反で失敗。対象Fixtureの関連設定をProject削除前に片付け、cleanupが本体の失敗を隠さないようにして同じ2件をまとめて再検証する。

再利用するHost手順はCoordinatorのローカル実行Contextに保存済み。専用Test DB・Node24・同範囲のescalationは承認済みであり、既定sandboxの接続失敗を外部Blockerとしない。新機能や全体検証の追加は不要。回答／再送／本人・Session拒否／明示再開の必要Evidenceを揃えてcompleted Reportを提出する。通常全体Testの既存index-name不一致は成功と報告せず、親の最終Snapshotで扱う。

## attempt03回収と実行Profile修正

Worker Hostのlocal-test-db source未注入でCodex exec前に停止、変更なし。Reportをcollectしたが、専用awop_testへの接続とMigration適用はCoordinatorが確認済みなので外部Blockerではない。none Profileで修正を再割当し、DB確認は既存のNode24 Host手順がloopback・awop_test・dev DBとの別identityを照合して設定を注入する。DB検証条件を省略せず、接続設定値をReport・Commitへ出さない。

## attempt04回収とHost検証

partial Reportをcollect。Fixture設定cleanupとproject-scoped回答参照を確認。Coordinatorの承認済みNode24 Host実行ではMigration適用済み、DB Testは1 pass／1 fail／0 skip。他者・古いSession拒否は成功。通知保存・明示回答・同一回答再送のassertionを通過後、safe-stop result受付後のLeaseがHELDのままでRELEASED期待に失敗し、明示resumeは未到達。

既存safe-stop result入力とacceptMessageの有限結果、waiting lease release policy／reservation条件を一括照合する。結果を未検査のまま進めず、Fixture不整合なら正式契約に合わせ、製品欠落なら本Ticketの最小Scopeで修正する。直接DB更新やassertion除去で解放成功を作らない。同じ2件のDB検証を回答→安全停止→明示再開まで同attemptで完走し、通常失敗を都度partialで返さない。managed-shellのP1001はHost接続成功と区別し、同じ承認済みescalationを使う。

## attempt05回収とHost検証

安全停止Fixtureのreasonを既存policyのstopped-within-graceへ合わせた1 Pathを確認してcollect。製品policyは変更なし。Coordinator Hostの専用DB2件は1 pass／1 fail／0 skip。通知・回答・再送・Lease解放が成功、続くresume結果がREJECTEDでACCEPTED期待に失敗した。他者／古いSession拒否も成功。DB未稼働とは扱わない。

resumeの有限reasonCodeをassertionへ含め、readWaitingTaskAuthoritativeState、readRunnerGate、resumeWaitingTaskInTransaction、execution-management条件をまとめて照合する。既存要件で必要な本人・Session・generation・契約・予約・実行枠の検査を弱めない。Fixture不足と製品不足を区別し、通常のエラーを隠さず同じ経路の最後まで修正する。製品実装はWorkerが担当し、Host再検証はCoordinatorが同じ承認済み手順で行える。

## attempt06回収と修正方針

3 Pathとpartial Reportをcollect。Host DBは1 pass／1 fail／0 skip、resumeはEXECUTION_NOT_RESUMABLEで拒否継続。新規のvalidation-only Session ID置換は実identityによる判断にならず、採用しない。今回追加した置換helper／定数だけ整理し、既存内部validatorの型と条件へ回答済みTask判断の同Session再開を明示的に接続する。通常再接続の条件、未回答拒否、他者・旧Session・世代・契約・Lease・Executionの照合は保持する。APIや新設定を増やさず、既存の再開条件を直すため上記最小Scopeを追加した。

REJECTEDまでの単一assertionだけで切り上げず、authoritative state／runner gate／resume condition／execution validationのどこで拒否されるかを有限codeで確認し、残る全条件をまとめて修正する。Host確認は既存Node24専用DB手順を再利用する。

## attempt07回収とHost検証

6 Pathを確認してcollect。仮Session IDのprojectionは削除済み、Serverが保存回答を本人・Runner・旧Session・世代へ照合した値を内部再開validatorへ渡す構造に修正。局所6件成功はReport確認。Coordinator Hostの専用DB2件は1 pass／1 fail／0 skip、明示resumeのEXECUTION_NOT_RESUMABLEは継続。

次回は再開入口のauthoritative projection、Runner gate、transaction内の旧Execution／Lease／予約／現行契約／latest conditions／新Execution検証を有限stageで切り分ける。必要な診断は本TicketのTestへ局所化し、永続ログ・新公開APIを追加しない。FixtureのTaskPlan／Contract／Baseline／Runner実行枠等を正式条件と照合し、最初のSession条件だけを変えて再提出せず、残る条件を一括確認する。Coordinator Hostは稼働しており、Worker内の接続制約をDB未稼働と記載しない。

## attempt08回収・利用者指摘の反映

Fixtureの現行Conflict Baselineと診断追加の1 Pathを確認してcollect。Host DBは1 pass／1 fail／0 skip。authoritativeProjection／runnerGate／transactionPrerequisites／latestConditionsの事前assertionは成功したが、実resumeはEXECUTION_NOT_RESUMABLEで拒否した。Testで再記述した条件の成功だけでは実transactionの成功にならない。

利用者から既存処理を壊さない修正が必要との指摘。次の修正前に変更した再開境界の全callerと不変条件を確認し、既存の別Session再接続・一般WAITING再開・未回答拒否・同Session回答済み再開を一つの検証範囲へ対応付ける。変更境界に関係する既存Testを選び、成功済み全体Gateを無目的に反復しない。実transactionの拒否地点を確認してから最小修正し、Fixtureの再記述だけで原因を推定しない。局所の条件変更ごとにpartialを返さず、変更と関連する回帰確認をまとめて行う。新しい製品機能・診断API・汎用frameworkは追加しない。

## attempt09回収とHost検証

Reportの23 Pathを確認してcollect。Fixtureへ既存Contract承認と未回答resume拒否assertionを追加、無関係な変更を保持。Host DBは1 pass／1 fail／0 skip。Lease解放と未回答resume拒否、回答と再送は成功し、回答済みresumeはEXECUTION_NOT_RESUMABLEで拒否継続。Reportの「verified」は局所範囲のみで専用DB成功を示さない。

Contract承認不足を補っただけでは拒否原因を確定できていない。次は実際に拒否した分岐／内部有限reasonを得る診断を優先し、再記述した事前条件やFixture不足の推測だけで再提出しない。局所Test内の観測と既存内部Errorの情報を使い、公開API・永続診断機能を追加せず、実状態を変えない。以前の診断が本体を観測していない問題を解消し、既存別Session再開／未回答拒否との回帰確認を維持する。

## attempt10回収と拒否原因確定

Reportと診断差分をcollect。Host DBは1 pass／1 fail／0 skip、実resumeの内部reasonはNEW_LEASE_NOT_HELD。execution-management-read.tsのreadLeaseForResumeExecutionはproject／task／claim／Runner／Session／generationだけで最新Leaseを取得する。旧・新Executionが同Sessionなら両queryは同一となり、旧RELEASEDと新HELDを同時に照合できない。取得時刻だけのFixture補正では解決しない。

呼出元が既に持つ旧Lease IDと作成した新Lease IDを内部lookupへ渡す等、旧・新Leaseを実identityで区別する最小修正を行う。所属・Session・世代・status・expiryの検証は保持し、一般の別Session経路にも影響がないことを関連Testで確認する。新Protocol／DB model／設定は不要。原因取得用に追加した観測callback・診断分類は用途を終えたら今回追加部分だけ整理し、公開API・永続Dataへ含めない。適切な局所assertionは保持する。

## attempt11回収・Host実行事故

Reportをcollect、変更なし。Codex更新前のcode-mode command runnerが見つからず、読取・実装・検証開始前に停止。Coordinatorは現在のcodex symlinkが更新後の版を参照し、対応するcode-mode host実体が存在することを確認。Ticketの外部Blockerにはせず、同じ差分と確定済みNEW_LEASE_NOT_HELD原因から再割当する。Agent Session停止・再起動や製品変更は行わない。

## attempt12回収と専用DB成功

6 Pathとpartial Reportをcollect。呼出元の旧Lease IDと新Lease IDを内部lookupへ渡し、実identityと既存validatorで照合する最小修正を確認。一時診断callback／分類は整理済み。Reportの関連Unit32件・型検査・Lint成功を確認。

Coordinator Node24 Host、専用awop_testで対象Integrationは2 passed／0 failed／0 skipped。通知保存、未回答resume拒否、回答、同一回答再送、安全停止・Lease解放、同Sessionの明示resume、新Executionのidentity／attempt／STARTINGと、他者／旧Session拒否・保存状態不変を確認。既存一般再開条件を弱める変更はない。新たなSource変更や成功済みDB検証の反復は不要。WorkerはこのCoordinator Evidenceを出典付きで確認し、実装全体のcompleted Reportへ整理する。親の横断Gate・全体index-name失敗はD1の局所成功と区別して残す。

## Coordinator最終受入確認

completed Reportをcollect。attempt02から13までの実差分を累積で照合し、正式Scope内の保存・回答・明示再開接続だけを確認。Coordinator Hostの専用DB2件成功・失敗0・skip0、関連Unit32件と型検査・Lint・Migration検証を局所Evidenceとして採用。回答受付はWAITINGを保持し、DENYを許可や自動取消しへ変換せず、本人の明示再開のみ新Executionへ接続する。旧／新LeaseはIDで区別し、既存identity・世代・契約・期限検証を保持。一時診断と仮Session置換は整理済み。親C5の横断Gate、全体index-name drift、公開依存固定とPRは最終統合で扱う。
