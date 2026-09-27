# AWOP-09-19-C27: 初期解析のControl Plane本番配送

- 状態：DONE
- 優先度：P1
- 見積もり：4人日
- 対応要件：[08](../../../requirements/08-maps.md) 13.7〜13.8、13.11、[02](../../../requirements/02-project-access.md) 4.3
- 対応AC：REQ-08-13.7、AWOP-09-19-C20
- 親：AWOP-09-19
- 依存：AWOP-09-19-C23、AWOP-09-19-C25、AWOP-09-19-C26、AWOP-09-19-C24
- 所有Repository：`awop-control-plane`

## 目的

C23の永続相関とC25／C26のRunner配送を本番Compositionで接続し、新規Projectの初期解析開始からDraft提出まで実際に到達させる。

## Write Scope

- `src/control-server/analysis/`
- `src/control-server/persistence/`
- `src/control-server/runner/`
- `src/auth/server-bootstrap.ts`
- `src/auth/server-production-runtime.ts`
- `src/auth/server-runtime-owner.ts`
- `src/instrumentation.ts`
- `src/app/api/projects/[projectId]/baseline-analysis/`
- `src/app/api/projects/[projectId]/baseline-drafts/route-shared.ts`（TaskなしDraftのBrowser読取Serializerのみ）
- `tests/baseline-analysis-api/`
- `tests/integration/baseline-analysis-api/`
- `tsconfig.control-plane-tests.json`
- `.github/actions/run-product-database-gates/action.yml`
- `package.json`
- `package-lock.json`

## 対象

- [x] C23の`InitialAnalysisRunnerDelegationPort`を本番Runner Session配送へ接続する
- [x] C25のBinding IDと認証済みSession Identityを使い、受領・失敗・結果不明を永続Correlationへ反映する
- [x] RunnerのDraft提出とC24のProject所有Evidence確定経路まで相関を維持する

## 対象外

- Analyzer／Runnerの実装、Web UI、通常Taskの配送
- 外部サービス接続、Source Code本文のControl Plane送信

## 受け入れ条件

- [x] 新規ProjectでProject Adminが開始すると、実Production Compositionを通して対象RunnerへTaskなしCommandが届き、Draftを読める
- [x] 同一Bindingの再送、並行開始、Process再起動、結果不明時に不要な重複実行を作らず、再開または安全停止を返す
- [x] Offline／未接続Runner、Session交代、Restore Generation不一致、Project／Repository越境を拒否する
- [x] 完了・失敗結果がC25契約とDB相関へ一致し、秘密値・ローカルPath・Source Code本文をBrowserへ返さない
- [x] 専用PostgreSQL Integration Gate、Production Composition Test、Route Test、Typecheck、Lint、Build、差分checkが通る

## 検証

- [x] 実Production Compositionを用いる配送・Draft読取のIntegration Test
- [x] 再送、競合、Runner拒否・切断、再起動、越境、古いSessionの否定系Test
- [x] 専用PostgreSQL Gate、Typecheck、Lint、Build、`git diff --check`

## 実装メモ

C23／C24と同じControl Plane Persistence・Composition Pathを編集するため、両Ticket受入後にDispatchする。C25／C26の固定契約を取り込む際にSource CodeやCredentialを外部へ送らない。

## Dispatch準備

C23／C24／C25／C26はDONE。Control Plane Group BranchはC24受入済みcommit `ef652a7`で、Dispatch時に同RepositoryのActive attemptはなく、Runner／Webの残作業ともWrite Scopeが重ならなかった。C25のProtocol公開commit `651408c`を使用するため、現行の旧Revision `5f52fe4`から依存を更新する。GitHub `awop-work/awop-protocol` の公開commit `651408c`をnpm依存として読み取り取得し、Control Planeのpackage/lockfileへ固定する操作は利用者が2026-09-27に明示許可済み。専用`awop_test` PostgreSQL GateはCoordinator受入前に実行する。未決定Decisionはなく、`none`／`control-plane`でworker-1へDispatch済み（attempt-01）。

## Coordinator Review

- attempt-01はProduction Runner Session配送、相関、Draft保存・再送の11 Pathと局所Test 16件成功を報告した。専用PostgreSQL Gateは未実施、通常BuildはTurbopack panicで失敗し、Group Branchにレビュー可能なcommitもない。部分成果として回収し、Scope内commitとBuild原因の切り分けをworker-1へ返してattempt-02をDispatchした。専用`awop_test` Gateはcommit確認後にCoordinatorが実行する。TicketはIN_PROGRESSを維持する。
- attempt-02はGroup Branch commit `4ec2616`（親`ef652a7`）のScope内11 Pathと差分checkを確認した。Coordinatorは隔離した同commitのTest build後、専用`awop_test` Gate 4/4・skip 0を実行した。通常BuildのTurbopack panicは同Snapshotで再現し、Webpack Buildは成功。ただし追加のProduction Composition TestはRoute依存の公開確認のみで、Admin開始からRunner配送、Draft保存・Browser読取までを検証していない。C27固有のDB Integration／否定系を追加するため`local-test-db`でattempt-03をDispatchし、IN_PROGRESSを維持する。
- attempt-03は`local-test-db`環境ProfileのSource判定でWorker実行前に停止し、実差分なし。Ticketの外部前提ではなく実行Profileの問題なので、同じ検証追加を`none`でattempt-04へDispatchした。専用DB GateはCoordinatorが担当する。
- attempt-04はProduction Compositionの開始・配送・Draft保存／読取・提出・再送を通す専用Integration Testを2 Pathで追加し、静的検証成功を報告した。Group BranchのHeadは`4ec2616`のままで追加Testのcommitがなく、Coordinatorは同一Snapshotの実差分確認とDB Gateを実行できない。2 Pathのcommit提出を求めてattempt-05をDispatchした。
- attempt-05はcommit `8e6aa1e`でProduction Flow TestをGroup Branchへ追加した。Coordinatorの同一Snapshot専用`awop_test` GateでC23／C24既存Testは成功したが、C27の初期解析POSTは`409 BASELINE_ANALYSIS_CONFLICT`となり、配送・DraftのFlowに到達しなかった。原因修正とGate成功を要求してattempt-06をDispatchした。
- attempt-06はfixtureのSHA値を補正したcommit `ef438f6`を提出した。差分はScope内のIntegration Test 1 Pathで`git diff --check`も成功したが、Coordinatorが同一commitで専用`awop_test` Production Flow Gateを再実行するとAdmin開始POSTが再び`409 BASELINE_ANALYSIS_CONFLICT`（期待`202`）となった。`initialAnalysis.start`までは到達し、配送・Draft読取には進まない。原因特定と修正を要求し、TicketはIN_PROGRESSのままattempt-07へ戻す。
- attempt-07はgeneric Project ScopeのRunner認可結果に`runnerId`がない場合を扱うcommit `1ba0416`を提出した。Coordinatorの同一commit専用`awop_test` Gateでは開始`202`、Runner配送、Bindingの`CLAIMED`、Draftの`DRAFT`保存を確認したが、Draft GETが`503`（期待`200`）で失敗した。加えて認証済みRunner principalと要求Runner IDの一致を確かめず要求IDを採用する経路が残るため、異なるIDの否定系Testを含め修正を要求する。TicketはIN_PROGRESSを維持しattempt-08へ戻す。
- attempt-08は認証済みRunnerと要求Runner IDの不一致を拒否するcommit `d7eda20`と否定系Testを提出した。Coordinatorの同一commit専用`awop_test` Gateは開始・配送・Draft保存まで進むが、Draft GETは引き続き`503`（期待`200`）で失敗する。読取Serializerの`safeMapContent`は`parseBaselineMapDraft`へTaskなし許可を渡さず、TaskなしDraftを拒否している。C27の受入条件であるBrowser読取を満たすため、他TicketのActive Scopeがないことを確認してSerializerの該当1 PathをWrite Scopeへ追加した。TicketはIN_PROGRESSのままattempt-09で修正する。
- attempt-09はTaskなしDraftのBrowser Serializerを修正したcommit `882314e`を提出し、Taskあり／なしのRoute Test 6/6を報告した。Coordinatorの同一commit専用`awop_test` GateではDraft GETが`200`になったが、続くSubmitは`400 BASELINE_DRAFT_REQUEST_INVALID`（期待`200`）で失敗した。Production RouteとLifecycleの別々のProject認可結果に対して、Audit Event検証がProjectContextのオブジェクト同一性を要求する箇所が有力な原因であり、実原因の確認と境界を保つ修正を要求してattempt-10へ戻す。TicketはIN_PROGRESSを維持する。
- attempt-10は別々に発行されたProjectContextを、Project・Actorと認証済みContextの検証後にLifecycle側Contextへ正規化するcommit `6385249`を提出した。Coordinatorは同一commitの隔離WorktreeでProduction Flow専用`awop_test` Gate 1/1、既存C23／C24のTaskなしDB Gate 2/2（いずれもskip 0）、Test build、Webpack Production Build、差分checkを確認した。WorkerのLifecycle／Route Test、Typecheck、対象Lintも成功。Admin開始からTaskなし配送、Draft保存・Browser読取、Submit・再読取、冪等再送まで到達し、既存Testと実装で並行Claim、永続再開、古いSession／Generation、Offline／越境、結果不明時の安全停止を確認したため受入可能と判断した。
