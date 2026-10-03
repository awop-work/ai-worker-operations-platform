# AWOP-05-10-R54: Demo Runner fixtureを受領準備契約へ合わせる

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：requirements/05-local-runner.md 8.2
- 依存：AWOP-05-10-R35（DONE）、AWOP-05-10-R39（DONE）
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop

## 目的

Control Plane PR #131のレビュー指摘を修正する。Head 5f262be2ccffc053e8eda31bfaa8c163324a216f、Base 50d65b794fcb0c76407d4a89bc858f9d70cd1870のCritical database gatesは68件中67 pass／1 fail／0 skip。Demo fixtureは旧status AVAILABLEだけでRunnerを作り、connectSession後の安全停止と受領意思・設定完了契約に適合せず、baseline-analysisが202でなく409となる。要件8.2とR35共有契約に基づく必須修正であり、ProductionのGateは変更しない。

## Write Scope

- `tests/integration/awop-11-02-c1/demo-initial-analysis-flow.ts`

Scope追加が必要なら編集前にCoordinatorへ報告する。

## 対象

- [x] Demo Runnerを未設定・安全停止から開始し、既存のCOMPLETE_SETUP／RECONCILE経路で受領同意・設定完了・現在Session／Generation／Grantの照合を成立させる
- [x] 設定完了だけではAVAILABLEにならず、現在Session照合後にREADYとなることをfixture準備で確認する
- [x] 既存のDemo作成・初回解析・Project境界・結果保存のassertionを維持する

## 対象外

- Production code、Schema、Migration、Protocol、依存、CI対象や期待statusの緩和
- 実ユーザーDB、通常Checkout、外部サービス、Commit／Push／PR操作
- 他のFixtureや無関係なRefactor

## 受け入れ条件

- [x] Runner準備がR35正規経路と現在Sessionに一致し、同意未設定／設定完了だけをAVAILABLEとして扱わない
- [x] 既存synthetic Demo実DB回帰が202の開始と後続assertionまで成功し、skipやGate弱化がない
- [x] 対象型検査・Lint・diff checkが成功し、変更はWrite Scopeだけである
- [x] Coordinatorが修正後PR HeadのcheckとCritical database gatesの成功、必須DBテストのpass／fail／skipを確認する

## 検証・引渡し

既存package.jsonのtypecheck:control-plane-tests、対象eslint、git diff --checkを使う。既存テストで回帰を検出するため、新規の重複Testは不要。専用loopback awop_testだけで実DB回帰を検証し、開発DB resetはしない。HostにTEST_DATABASE_URLがない場合はDB未実行を明記し、実装と静的検証を進めてCoordinatorへ引き渡す。Coordinatorがローカル専用DBまたは最終HeadのCIで実DBGateを確認する。全体checkは最終PR CIが所有し、Workerで反復しない。

## Coordinator準備

R35／R39はDONEで固定済み契約を確認。三WorkerはIDLE。仕様とControl Planeは同名Group Branch、Control Plane Headはレビュー対象と一致しclean。前BranchのAWOP-11-01検証生成物4件はstashへ保存済み。対象Fixtureに予約Scopeの競合はない。GitHub PR #131の読み取り・fetch・修正pushは利用者承認済みだが、Workerは外部操作をしない。

## attempt-01回収とPR更新

partial Reportを回収し、対象1ファイルの差分を確認。RunnerをPAUSEDで作成し、手動Binding挿入を既存AUTHORIZEへ置換、COMPLETE_SETUP後のENABLED／PAUSED／NOT_READY、現在Session／GenerationのRECONCILE後のENABLED／AVAILABLE／READYをassertする。既存解析・Project分離・機密非公開・結果保存のassertionを保持。連続したfixture準備のため既存Fileに同居し、旧手動Binding経路と固定Session定数を除去した。

WorkerのPrisma Client生成・対象型検査・Lint・diff checkは成功。DB環境がないため実DB未実行を確認し、未受入のIN_PROGRESSを維持する。更新中にRemoteへ別Commit d8ffd4b814ef5c84f5df1732d55454a5560a6f73（Device自己登録解除）が追加されたため、未pushの修正だけを載せ直した。Fixtureへの競合なし、既存認証経路への変更なしを確認し、通常pushした。修正Commit／PR Headは339eaa6。最終Headの一般CIとCritical database gatesをCoordinatorが確認する。仕様RepositoryのRemote変更は未承認のため行わない。

## 最終HeadのCI確認と引渡し

CoordinatorはHead 339eaa61684aace2946c4974983fc732d848e92bの[CI run 37142523534](https://github.com/awop-work/awop-control-plane/actions/runs/37142523534)を確認。check SUCCESS、Critical database gates SUCCESS。DBは74 pass／0 fail／0 skipで、synthetic Demo source checks creation and initial-analysis regressionも202の開始から結果保存・Project分離・機密非公開の後続assertionまで成功。schedule専用Database gates jobのskipはPR event設計によるもので、必須DBテストのskipとは区別する。PRの現在HeadとCI対象Headは一致している。

attempt-01の唯一の未確認であった実DBGateはCoordinatorのCI確認で解消した。Workerは現Headの対象Sourceと既存Evidenceを読み取りで確認し、担当範囲のcompleted Reportを返す。新しい製品変更、成功済み検証の反復、DB接続、Commit／Push、仕様Ticket編集は不要。Worker自身の静的検証とCoordinatorが確認したCIの実DBEvidenceを区別して報告する。

## Coordinator受入

このローカル修正は当初R42として実行・受入したが、仕様PR #242の最新Head取得時に同IDが自己登録解除APIへ既に割当済みと判明したため、正式TicketをR54へ訂正した。元attempt artifactのIDは当時の実行識別子として保持し、二つの受入SummaryをR54配下へ移した。Source・Commit・CI Evidence・受入判断は不変。

attempt-02 completed Reportを確認・回収。Worker Worktreeはclean、Headは339eaa61684aace2946c4974983fc732d848e92bのままでSource変更なし。要件8.2・R35契約・対象1ファイルの差分・四AC・静的検証・最終Headの実DB74件を照合して受入した。[PR #131](https://github.com/awop-work/awop-control-plane/pull/131)へ修正を反映済み。レビュー指摘は必須修正として解消。仕様Remoteへのpush、レビュー返信、Mergeは行っていない。
