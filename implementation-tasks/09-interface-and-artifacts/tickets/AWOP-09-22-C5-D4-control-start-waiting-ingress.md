# AWOP-09-22-C5-D4: 受領後の実行開始・判断待ち・安全停止の契約を接続する

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 親：AWOP-09-22-C5
- 所有Repository：awop-control-plane
- 依存：AWOP-09-22-C5-D0、D1（DONE）
- 対応要件：requirements/05-local-runner.md 8.7、requirements/06-task-assignment.md

## 目的

既存CLI受領で作られるSTARTING Executionと、Workerの追加判断・安全停止を受け付ける条件の不一致を修正する。新しい利用機能・Command・APIは追加しない。

## Write Scope

- `src/control-server/runner-transport/task-transport.ts`（既存開始／判断待ち／結果受入の契約接続のみ）
- `src/control-server/task-assignment/queue/waiting-lease-release.ts`（既存安全停止結果の照合のみ）
- `src/control-server/task-assignment/queue/queue-repository.ts`（SAFE_STOP consumerの同START安全停止結果の照合・既存Lease解放への接続のみ）
- `src/control-server/persistence/command-outbox/command-result-applicability.ts`（同じ結果のversion／再送適用条件のみ）
- `src/control-server/persistence/command-outbox/command-result-authorization.ts`（同じ結果の認可境界のみ）
- `src/control-server/persistence/command-outbox/command-result-repository-support.ts`（上記サーバー所有状態の伝達のみ）
- `src/control-server/persistence/command-outbox/command-result-repository.ts`（上記保存・再送接続のみ）
- `src/control-server/persistence/command-outbox/command-result-waiting-safe-stop.ts`（同STARTの判断待ちによるversion増加の厳密照合のみ）
- `src/control-server/persistence/command-outbox/command-replay-contract.ts`（既存Result applicabilityのサーバー所有状態の型伝達のみ）
- `src/control-server/persistence/command-outbox/command-replay-input.ts`（上記内部入力の実行時検査のみ）
- `tests/integration/awop-09-22-c1/`（対象境界の専用DB回帰）
- `tests/integration/awop-09-22-c5-d1/`（対象境界の専用DB回帰）
- `tests/unit/awop-09-22-c1/`（必要な局所回帰）
- `tsconfig.control-plane-tests.json`（今回の対象Unit Testを既存明示includeへ接続するだけ）

## 受け入れ条件

- [x] 実受領producerが作成したSTARTとExecutionを使い、Workerが同Command処理中に判断要求し、安全停止結果を返す不一致を専用DBで再現する
- [x] 開始状態と判断要求の正式契約を既存producer／consumerに沿って接続し、架空STOP・Fixtureによる状態補正なしで通知保存・WAITING・安全停止後の旧Lease解放まで確認する
- [x] 未回答再開拒否、回答後もWAITING、明示再開で新Execution／Leaseを作るD1経路を維持する
- [x] 他者・旧Session／generation・別Execution・別Command・不正payload・安全停止未確認・再送の否定系を変更リスクに応じて確認し、認可・再送・transaction条件を弱めない
- [x] 他者差分を保持し、型検査・必要な局所検証・専用DB結果と残る未確認事項を報告する

## Coordinator Handoff

C5 attempt33 Hostは両接続種別とも受領までPASS、取得済みSTART handlerからの判断要求がRUNNER_TASK_HTTP_REJECTED。claimはSTARTINGを作るが、task-transportのevent認可とWAITING mutationはRUNNINGを要求する。acceptResultInProductionはstarted値を含むResultを保存するものの、確認範囲で開始状態更新が見つからない。またWAITING中のsafe-stop ResultはSTOP／CHECKPOINTだけを許すため、同START処理中の追加判断からの安全停止と不一致がある。これらを一括で照合し、結果を先に送ってから新しいCommandを架空に期待する設計にしない。

変更方法を推測で固定せず、既存ProtocolとRunnerの実producer、状態遷移・認可要件を読む。STARTINGにある本人Executionからの正当な判断要求と、その同Commandの厳密な安全停止結果を扱う必要を具体化する。単にすべてのevent／resultを許可したり、started:trueだけで任意の状態を更新したりしない。既存Safety Queue経由と直接処理の両方の適用箇所を確認する。Scope外の変更が必要なら具体的Pathと理由を返す。

標準Control Plane Group worktreeの未Commit差分を保持する。Runner C5、Web、Protocolは読取のみ。Branch切替・stash・Commit・外部接続・PRは行わない。承認済み専用loopback awop_test、既存Host手順を再利用し、dev DB／他者データの削除やschema resetはしない。Worker sandboxでDBへ接続できない場合は実行可能な既存Testを提示し、CoordinatorがHost実行する。DB設定の秘密値・Raw Logを出力しない。

## READY確認

D0／D1受入済み。現Control PlaneのActive Workerなし、C5 Runner Harnessと非重複。既存05要件のWorker追加判断・安全停止と06要件の明示再開に限定する。実CLI認証確認・最終横断・公開依存固定・親PRはC5／親で扱う。

## attempt01回収と復旧

環境profile検査でlocal-test-db source unavailable or unsafeとなり、Codex exec前に停止。changed_pathsなし、製品変更・検証は未実施。Reportをcollectしたが外部の製品前提Blockerではなく実行準備の問題のためIN_PROGRESSを維持する。

profile noneで再割当し、実装・型検査・対象局所検証を進める。DB接続値の取得や環境guard緩和は行わない。専用DB検証は既存Coordinator Hostのメモリ内注入・awop_test guardを使うため、対象Test入口と実行手順をReportへ提示する。DB未実施は成功にせず、DB evidence確認後に受入を判断する。

## attempt02回収とReview

partial Reportと2 Source Pathをcollect。STARTING中のWAITING限定受入、同STARTのINTERRUPTED／started:true／厳密なSAFE_STOP照合、旧Lease解放の接続を確認。型検査・compile・Lintエラー0・既存Unit36件はReportの範囲であり、新規経路のDB Evidenceではない。全体regularの既存migration index assertion失敗は未解消として保持し、成功と扱わない。

runnerResultSafetyKindは依然STOP／CHECKPOINTだけをSAFE_STOPに分類するため、Safety Queue有効時に今回START結果が旧Lease解放へ届くか未確認。直接処理・Queue consumer・永続safeSummary・再送をまとめて照合し、この境界を接続する。変更なしの既存Testだけで受け入れず、実受領STARTING→判断通知→同START安全停止→回答→明示再開と必要な拒否の対象Integrationを追加／更新する。Scope外のQueue consumer修正が必要なら具体的Pathを先に返す。Coordinator Hostは対象経路が揃ったSnapshotで実行する。

## attempt03回収とScope照合

Source変更なしのpartial Reportをcollect。Runnerの正式resultがINTERRUPTED／started:true／SAFE_STOPを返すことと、queue-repository.tsのSAFE_STOP consumerもSTOP／CHECKPOINT限定であることを照合。既存の安全停止経路を接続するため、このconsumerファイルだけをWrite Scopeへ追加する。Queueそのものの再設計・新しいCommand・状態・設定は含めない。実producer→分類→consumer→Lease解放→回答／明示再開を一括で修正・検証する。

## attempt04回収と専用DB結果

4 Pathとpartial Reportをcollect。Safety Queue分類・consumer・永続safeSummaryと直接Lease解放の接続、対象Integration2件追加を確認。Write Scopeの2 Directoryを個別bulletへ分けてToolingのPath照合を修正した。型検査・compile・Lint局所成功はReportの範囲。

既存Coordinator Hostの専用awop_testで4件実行、2 pass／2 fail／0 skip。新規直接処理・Queue経由とも最初の判断待ち・同START安全停止・旧Lease RELEASEDまでのassertion成功、続く同一result再送でauthorizeScopedMessageが拒否した。既存D1回答／明示再開・他者／旧Session拒否2件はPASS。

Lease検索はwaiting event再送だけRELEASEDを許し、result再送はHELD限定のため解放済み同一結果を照合できない。保存済みResult／Commandの不変identity・digest・sequenceと旧Lease identityを厳密に確認して再送を冪等に扱い、解放済みLeaseから新規／改変結果を許可しない。Queue重複処理・同一Sessionの新Execution／Leaseの取り違えも防ぐ。同じ4件で残る直接経路の回答／再開まで確認する。

## attempt05回収と専用DB結果

2 Pathとpartial Reportをcollect。保存済み同一Resultのidentity／summary照合、同Claimかつ実行開始以前の旧RELEASED Lease照合、再送時の副作用なし受付を確認。型検査・compile・局所Lint成功はReportの範囲。

Coordinator Host専用DBは4件中3 pass／1 fail／0 skip。Queue経由の安全停止・解放・再送、既存D1の回答／明示再開・他者／旧Session拒否がPASS。直接処理も回答後の明示再開、新Execution STARTING／Task IN_PROGRESS、旧Result拒否までassertion成功。最後のLease配列順序assertionで失敗し、Fixtureの同一NOWによりacquiredAt降順だけでは新旧が定まらない。新旧Lease IDを正式claim結果／旧Fixture identityで照合し、並び順を状態の証明にしない。製品Sourceを追加変更せず対象assertionを修正し、同4件を確認する。

## attempt06回収と専用DB結果

1 Test Pathとpartial Reportをcollect。新旧LeaseのID照合修正、Queue dispatch前のHELD状態で同一Resultを再送する確認追加を照合。専用DBは3 pass／1 fail／0 skip。直接処理の通知・安全停止・解放・再送・回答／明示再開と既存D1の2件はPASS。Queue処理前の再送はauthorizeScopedMessageで拒否。

保存済みResultの厳密一致がある場合もLease検索をRELEASED限定にしているため、Queue処理前のHELD Leaseに届かない。厳密一致の再送に限り同じ旧LeaseのHELD／RELEASEDを照合し、期限・identity・generationと副作用なし条件を維持する。新規／改変結果にはこの例外を適用しない。Queue処理前後を同じTestで確認し、既存成功の直接処理を保持する。

## attempt07回収と専用DB成功

2 Pathとpartial Reportをcollect。厳密に同一の保存済みResultに限るHELD／RELEASED照合、同Claim／開始時刻以前のLease・期限・解放時刻・副作用なし条件を確認。対象型検査・compile・Lint・Unit11件成功はReportの範囲。

Coordinator Hostの既存guard付きawop_testで対象4件が4 pass／0 fail／0 skip。直接処理のSTARTING→判断待ち→同START安全停止→旧Lease解放→同一再送→回答→明示再開、新旧Lease ID照合と旧結果拒否、Safety Queue処理前後の再送・単回解放、既存D1回答／同Session再開と他者／旧Session拒否を確認した。新規API・人工STOP・Fixture状態補正なし。C5横断はこのSnapshotで実行する。正式completed Report整理後にD4受入へ進める。既存全体regularのmigration index assertion失敗は未解消として残す。

## Coordinator受入（attempt08）

completed Reportをcollect。追加Source変更・検証反復なし、attempt07の確認済みSnapshotを保持。累積4 Path（transport、Queue consumer、waiting Lease release、対象Integration）と5つのACを照合した。実受領producerからの不一致はC5 Hostで再現し、D4専用DB4件で修正境界の直接／Queue処理と必要な拒否を確認した。型検査・compile・局所Lint／UnitのEvidenceを継承しD4を受け入れる。

C5横断ではHarnessのsafe-stop結果がCOMPLETEDを送るため409となった。このTest入力の不一致はRunner C5 attempt36で修正中であり、正式INTERRUPTEDを検証済みのD4を再実装しない。親の実Provider確認・Finalizer横断・公開依存固定・PR、既存regularのmigration index assertion失敗はD4完了に含めない。

## 受入訂正・C5 attempt37の原因照合

C5の正式INTERRUPTED修正後も409が継続。attempt37でC1実受領outboxのresultTaskVersion=1と、WAITING遷移後Task version=2の不一致を特定。command-result-authorizationのSTATE_VERSION_MISMATCHが結果拒否に至る。既存D4 IntegrationはC1のreplay version Snapshotを省略しており、この実受領条件を確認できていなかった。AC確認不足のためD4の受入を訂正しIN_PROGRESSへ戻す。

実C1受領producerを使う対象Integrationへ修正し、結果のSnapshotを省略しない。本人の同Execution／同STARTの正規WAITINGと安全停止に限定して既存version認可を接続し、無関係なTask変更・別Command・旧Execution・改変Resultの拒否を維持する。result applicabilityとreplay Snapshotも同じ条件で照合する。一般的なversion検査を無効化せず、Commandのimmutable identity・認可・transactionと永続Snapshotを保つ。直接／Queue経路の回答／明示再開まで実受領条件で確認する。既存Source ScopeとC1／D1 Test Directoryで対応し、Scope外Pathが必要なら具体化する。

## attempt09回収と実受領DB結果

partial Reportの9 Pathを確認してcollect。内部状態型を伝達するcommand-replay-contract／inputの2 Pathを目的限定でScopeへ追加し、Toolingが認識するようcommand-result対象5 Pathを個別記載した。実C1受領producerとTask／Queue resultVersion Snapshotを保持するFixtureへ変更されたことを確認。

専用DBは1 pass／3 fail／0 skip。直接／Queue安全停止と既存回答経路の結果保存がacceptResultInProductionで拒否、他者／旧Session拒否はPASS。TaskだけでなくQueue version、作成時認可・結果apply・Snapshot伝達の全条件を一括照合し、最初の有限エラーcodeを握り潰さず特定する。新規Unitファイルはtsconfigの明示includeに未接続でcompiled実行対象が存在しなかった。対象1ファイルをincludeし型検査・実行へ接続する。一般的なバージョン検査・Fixture Snapshotを省略して通さず、同じ実受領経路で修正を確認する。

## attempt10回収と検証結果

13 Pathのpartial Reportをcollect。作成時applyへのサーバー所有状態伝達、正規化済みsummary照合、新規Unitの明示includeを確認。Coordinatorで当該Unitを実行し3 pass／0 fail。guard付き専用DB4件は引き続き1 pass／3 fail／0 skip、結果保存のcatchで拒否。成功・受入にはしない。

原型の有限repository error codeをTest専用境界で確認し、認可／Task・Queue version／Snapshot／digest／結果applyのどの条件が最初に拒否するかを特定してから修正する。製品の応答を緩和する診断APIやRaw payload出力は追加しない。canonical Testは実C1のSTARTに対して旧STOP用SUCCEEDEDを送っていないかも照合し、型と開始済み中断結果を実producerへ合わせる。成功条件の省略やFixture version補正をせず、実受領・実Command claimの時系列を保持する。

## attempt11回収と実受領検証

対象Integrationの1 Pathとpartial Reportを確認してcollect。実C1受領で作られるPENDINGのSTARTを、正式Task TransportでclaimしてSENTにした後、同Commandから判断要求と中断結果を送る時系列へ修正した。Task／Queue version Snapshotは保持し、人工STOPやDB状態補正は追加していない。

Coordinatorの専用awop_testで4 pass／0 fail／0 skip。直接処理とSafety Queueの判断待ち、安全停止、旧Lease解放、再送、回答、明示再開および他者／旧Session拒否を確認。同SnapshotのC5 Hostでも両接続種別Fixtureの結果受信409が解消し、USER_DECISION／TASK_RESUMEがPASS。実Provider本体の成功とは扱わない。

C5に残るCOMMAND_CLAIM_EMPTYとWEB_FINALIZER_ELIGIBILITY_HTTP_503は、再開後の指示取得とFinalizer確認でありD4の結果受入成功と区別する。D4のSource変更と同じDB検証を繰り返さず、確認済みEvidenceをcompleted Reportへ整理後に受入する。既存全体regularのmigration index assertion失敗、実Claude接続の後日指定、親横断と公開依存固定・PRは未完了として保持する。

## Coordinator受入（attempt12）

completed Reportを確認してcollect。attempt12に追加実装・検証反復はなく、attempt11の確認済みSnapshotとEvidenceを継承する。実C1受領のTask／Queue version、正式START claim、同Executionの判断要求と安全停止、直接／Safety Queue処理、同一再送、回答後WAITING維持と明示再開、他者／旧Session拒否を対象4件の専用DB成功で確認した。限定version適用と既存認可境界の差分、型検査・compile・局所Unit／Lintを照合し、全5項目を満たすためD4を受け入れる。

C5 Hostでも判断回答と再開まで成功したが、再開後の指示取得とFinalizerはWorker-2のC5 attempt38で修正中。親の完了、実Claude接続、既存regular失敗の解消、公開依存固定・PR完了とは扱わない。
