# AWOP-05-10-R54-AUTH: Next.jsモジュール境界によるRunnerの誤った401を修正

旧ID `AWOP-05-10-R54` はこのTicketのhistorical alias。文書上の正式IDは `AWOP-05-10-R54-AUTH`。過去のartifact directoryとSource testのID・名称は変更しない。Main側の `AWOP-05-10-R54` Ticketとは別の作業である。

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none（DB検証はCoordinator指定の専用Test DBで別途実施）
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop
- Base commit：e8dc2e2fd70670c87aa56df35f0c45c33550ba85
- 優先度：P1
- 見積もり：1人日
- 対応要件：requirements/05-local-runner.md §8.6（REQ-05-08）
- 依存：AWOP-05-10-R45（DONE）

## 目的

登録済みRunnerのConversation／Finalizer取得が、Next.jsのinstrumentationとRouteで認証コードが別ロードされることで常に401になる不具合を解消する。

## Write Scope

- `src/control-server/runner-transport/runner-authentication.ts`
- `src/auth/server-runtime-owner.ts`
- `src/app/api/runner/v1/conversation/claim/route.ts`
- `src/app/api/runner/v1/conversation/send/route.ts`
- `src/app/api/runner/v1/conversation/delivery/route.ts`
- `src/app/api/runner/v1/finalizer/claim/route.ts`
- `src/app/api/runner/v1/finalizer/delivery/route.ts`
- `src/app/api/runner/v1/finalizer/route.ts`
- `tests/unit/`
- `tests/integration/awop-07-12-r6-runner-authentication.test.ts`
- `tsconfig.control-plane-tests.json`

## 対象

- [x] 別モジュールロードでprivate Symbolが一致しない失敗を再現し、認証済みPrincipalの確認を認証インスタンス側で完結させる
- [x] 同じ不具合を持つConversation／Finalizerの呼び出し側を最小範囲で更新する
- [x] モジュール境界を含む回帰検証と認証拒否条件の検証を行う

## 対象外

Polling頻度変更、公開API／Protocol／DB Schema変更、Credential再発行、利用者のRunner・Keychain・開発DB操作、WorkerのCommit／Push／外部接続。認証を外す、shape一致だけでPrincipalを信頼する、公開可能なSymbolへ置き換える対処は禁止。

## 受け入れ条件

- [x] 正当なCredentialと現在Sessionを持つRunnerのConversation／Finalizer APIが、別ロードされたAPIモジュールでも誤った401を返さない
- [x] 不正／失効Credential、Runner／Session／世代不一致、偽造Principalを拒否し、既存Project Scope認可を維持する
- [x] 旧状態で失敗する回帰Testを確認し、修正後に成功する。既存認証の必須DB Testと対象型検査・diff checkが成功する
- [x] Coordinatorが実差分・認可境界をレビューし、通常起動元へ反映後の実RunnerログでConversation／Finalizerの継続401が解消したことを確認する

## 検証分担・実装メモ

調査時、commands／initial-analysis／Heartbeatは成功する一方、conversation/claimとfinalizer/claimは継続401。実Next dev生成物ではrunner-authentication.tsが `(instrument)` と `(rsc)` の別module IDで存在し、privateな `Symbol("runner-project-scope-principal")` をそれぞれ作る。runtime ownerはprocess上の共有registry経由でRouteへ渡るため、Route側のstandalone readerが別Symbolで照合するとnullになる。Workerはこの仮説を回帰Testで確認してから修正する。

認証インスタンス所有の検証・projectionを再利用する最小の方法を選ぶ。テストのために秘密値を出力しない。実DB検証はHost指定の専用Test DBのみ。通常CheckoutはWorkerが変更しない。Coordinatorが局所検証後に受入差分だけを通常Checkoutへ反映し、make dev再起動と実通信を確認する。PR・Commitは今回依頼に含めない。

## READY判定

R45 DONE、既存Group worktree clean、全Worker IDLE、対象Sourceに他Ticketの実行中Scopeなし。未承認Decision・外部接続なし。実ユーザーデータは変更しない。

## attempt-01回収・継続方針

Hostがlocal-test-db sourceを取得できずCodex起動前に終了。差分なし。実装可能なためTicketはIN_PROGRESSを維持し、noneで再Dispatchする。WorkerはDB不要のモジュール境界回帰・修正・型検査を先行し、DB未検証を明記する。必須DB検証と通常サーバー連携は受入前にCoordinatorが補完する。

## Coordinator受入

attempt-02 completed Reportを回収し、Source8ファイルとTest2ファイルの実差分をレビュー。private SymbolとCredential／Session／世代／Project Scopeの検証を保持し、認証インスタンスのreaderを6 RouteとRuntime Ownerへ接続する最小差分。Finalizerの認証Errorはmodule-local instanceof依存を理由コード判定へ変更。不要なLayerや公開Contract・Schema変更なし。

Workerの修正前回帰失敗、修正後17件（fail0／skip0）、関連12件（fail0／skip0）、対象型検査・Build・Lint成功を確認。Coordinatorが専用awop_test DBで `tests/integration/awop-07-12-r6-runner-authentication.test.ts` のcompiled Testを実行しpass1／fail0／skip0。失効Credential、古いSession、世代不一致と偽造Principal拒否を含む。

通常Control Planeへ受入差分のみ適用し、Control Planeのみ再起動。実Runnerからのconversation/claimとfinalizer/claimが継続200となり、commands／initial-analysis／remote-cancel／availability／Heartbeatも正常応答。Webの既存変更は保持。Commit・Push・PRは未実施。

既存Runtime Owner Test2件のlogout依存キー期待値の失敗は修正前にも再現。今回差分による回帰ではなく未修正として残す。Repository全体check／CIは今回未実行。
