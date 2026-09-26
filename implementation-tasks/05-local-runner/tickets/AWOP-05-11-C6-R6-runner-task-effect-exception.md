# AWOP-05-11-C6-R6: Installed RunnerのTask effect例外修正

- 状態：CANCELED
- 優先度：P0
- 見積もり：3人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-runner`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.6、8.7
- 対応AC：AC-08、AC-18、AC-21
- 依存：AWOP-05-11-C2、C5、C6-R3の固定成果とC6-R5 attempt-01の共有Session修正。C6 attempt-35の実Gate診断を入力とする。C6／R5の全体受入は開始条件にしない
- Environment Profile：`none`。専用`awop_test`・実loopback TLS・新しい局所署名済み配布物による最終GateはCoordinatorが行う

## 目的

installed RunnerがWorktree作成後、Task Operation Journalへ`UNKNOWN`／`result:null`を記録してTask開始前に`process-start-rejected`を返す原因を局所再現で特定し、Taskの実行・Heartbeat・Result永続化まで進める。

## Write Scope

- `runner-task-ingress.ts`（Task effect境界の原因修正だけ）
- `remote-cancel-production-host.ts`（installed Task compositionが原因の場合だけ。C6-R5の共有Session変更を保持）
- `task-worktree-lifecycle.ts`（Worktree capabilityが原因の場合だけ）
- `remote-cancel-repository-binding-state.ts`（Binding publicationが原因の場合だけ）
- `tests/unit/awop-05-11-c2-task-transport.test.ts`
- `tests/unit/awop-05-11-c2-production-host.test.ts`
- `tests/integration/awop-05-11-c2-task-transport.test.ts`（局所再現に必要な場合だけ）

まず対象Testで例外境界を固定値だけで再現し、原因が示された最小Pathだけを編集する。Operation Journalの永続契約、Task Execution／OS境界、Control Plane／Protocol、C6 Test、署名・配布Scriptを変更しない。上記以外のPathが必要なら、編集前に原因と最小Scopeを`partial` Reportで返す。

## 対象

- [ ] C6実Gateと同じWorktree作成・Repository Binding一致・Task effectの経路をRunner局所Testで再現し、例外の発生位置と固定codeを確定する
- [ ] 例外の原因を最小修正し、有効なTaskが開始してHeartbeat／Resultまで進むことを示す。実行前提が不足する場合は安全な固定reasonでfail closedする
- [ ] C6-R5の共有Session、Operation ID一意性、Credential／Generation／stale拒否、Worktree／Binding境界を維持する

## 対象外

- Journalの`UNKNOWN`・`result:null`という例外記録規則の緩和、認証・Worktree・OS境界の迂回、公開Protocol／DB契約変更
- C6 Testの期待値緩和、Mock結果による実Gateの代替、Remote Cancel Finalizerの再設計

## 受け入れ条件

- [ ] 対象局所Testが修正前の`UNKNOWN`／`result:null`を再現し、修正後にTaskの実開始と一意なResultを確認する
- [ ] Coordinatorの修正Snapshotから作った局所署名済みinstalled Runnerと専用`awop_test`・実loopback TLSで、Taskが開始し、実Heartbeatと正常Resultが現Sessionで受理・永続化される
- [ ] 既存Session／Credential／Generation／stale拒否とfail-closed条件が維持される
- [ ] 対象Unit／Integration、Runner Typecheck、Native／配布Build、deep strict署名検証、`git diff --check`が成功する。C6全体の後続拒否GateはC6で判定する

## 検証

- [ ] 原因境界の局所再現と修正後の対象Testを先に実行する
- [ ] Runner Typecheck、対象Test、必要なBuild、差分checkを行う
- [ ] Coordinatorが新しい局所署名済み配布物でC6の対象ライブCaseを実行し、Task Result、Heartbeat、Journal、DB永続状態を確認する

## 起票根拠とREADY Gate（2026-09-24）

C6 attempt-35を回収後、CoordinatorはC6の対象ライブ1ケースだけを専用`awop_test`・実loopback TLS・C6-R5 attempt-01の局所署名済みRunnerで実行し、1 fail／skip 0を確認した。Result Routeは現Sessionで受理されたが、Taskは`DISABLED`・`process-start-rejected`・`started=no`。対象Operation Journalは`record=present`・`status=UNKNOWN`・`resultValue=null`で、Worktreeは`created`、Repository Bindingは`matching`。Runnerの`receiveAndRun`はTask effectが例外化すると`UNKNOWN`／`result:null`を保存するため、実Process起動拒否と断定せず、Worktree準備後のeffect境界を局所再現する。秘密値、ID、Journal本文、Raw Log、ローカル絶対Pathは外部向けEvidenceに載せない。

C2／C5／C6-R3はDONE。C6-R5は共有Session修正の局所Testと局所署名が完了したSnapshotとして固定され、同じRunner worktreeの対象PathにActive Workerはいない。C6はControl PlaneのTest専用Scope、R4はControl Plane Sourceで、同時のWrite Scope競合はない。新配布物の局所署名と実GateはCoordinatorが実施可能で、外部接続・公開操作は不要。依存、Gate、所有Repository、非重複のActive Scopeを確認してREADYへ進める。

## Coordinator Review（2026-09-24）

attempt-01は変更Path 0件、Runner Typecheckと既存installed Task局所Test 8件成功の`partial`として回収した。局所TestはWorktreeとBindingを準備し、既定の空`boundaryOptions`に従って`os-boundary-unavailable`でfail closedする。C6実GateのJournal `UNKNOWN`／`result:null`は再現しなかった。CoordinatorがC6 Fixtureの字句PathとRunner Worktree lifecycleの`realpath`返却を比較すると、既存Bindingと再公開Bindingの`localRoot`不一致が例外候補となった。C6のTest専用Scopeでまず正規化を検証し、同じ署名済みRunnerの対象ライブCaseで原因を確認するまで、本Ticketに製品Source変更を要求しない。R6は`IN_PROGRESS`のまま保持する。

C6 attempt-36のFixture正規化後、同じ署名済みRunnerの実GateはJournal `FAILED`・Result Object・`os-boundary-unavailable`を返し、旧`UNKNOWN`／`result:null`を再現しなかった。R6が対象としたRunner effect例外は製品SourceではなくC6 FixtureのRoot表現不一致が原因で、Runner変更は不要と確定した。本Ticketを`CANCELED`とし、OS境界の未成立はR6へすり替えずC6の前提Gateとして扱う。
