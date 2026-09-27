# AWOP-09-19-C11-D1-R2: Runner Finalizer成果のGroup Branch実体化

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：[04](../../../requirements/04-workflow.md) 7.7、[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親：AWOP-09-19-C11
- 依存：AWOP-09-19-C11-D1、AWOP-09-19-C11-D1-R1、AWOP-09-19-C26
- 所有Repository：`awop-runner`

## Dispatch準備

依存3件はDONE。Runner Group Branch `coordination/awop-09-19-ui-review-followup`のHeadは`678682e92c220c5117df7c6c26f286606804bc87`で、C26の2 Commitだけを含む。隔離した同HeadではD1／D1-R1のFinalizer本体、Production Session接続、専用Testが存在せず、`tsconfig.json`は現行のRepository Root配置をCompile対象にしている。D1／D1-R1の受入済みReportと作業成果を保持し、現行Layoutへ移してCommitする。RunnerのActive attemptはなく、専用DB・実GitHub接続は不要。`none`／`runner`でDispatchする。

## 目的

受入済みD1／D1-R1のFinalizer成果をC26と同じRunner Group Branch Headへ実体化し、Production起動から認証済みSession、Operation Journal、結果Deliveryまで利用可能にする。

## Write Scope

- `finalizer/git-finalizer.ts`
- `finalizer/index.ts`
- `finalizer/process-ports.ts`
- `finalizer/task-worktree-binding.ts`
- `transport/finalizer-transport.ts`
- `transport/index.ts`（旧`src/finalizer/`・`src/transport/`の受入済み成果を現行Root配置へ移す範囲）
- `main.ts`
- `remote-cancel-http.ts`
- `remote-cancel-production-host.ts`
- `runner-task-ingress.ts`
- `operation-journal.ts`、`operation-journal-contract.ts`
- `tests/finalizer/git-finalizer.test.ts`
- `tests/transport/finalizer-transport.test.ts`
- `tests/integration/awop-09-19-c11-finalizer-production-session.test.ts`
- `tests/unit/awop-09-19-c11-finalizer-production-session.test.ts`
- `tsconfig.json`（受入済みSourceを現行Compile範囲へ含めるために必要な場合のみ）

## 対象

- [x] D1のCommit／Push／Draft PR処理、Snapshot・staged tree・mode検査、冪等Journal、結果不明時照合を現行Branchに保持する
- [x] D1-R1のProduction Session Claim→認証・Scope照合→Task Worktree→Result Delivery受理→通知済み記録を現行Hostへ接続する
- [x] Delivery失敗時は同じResultを再送し、二重Git操作を行わない。未構成・不一致・古いSession／Generationは外部書込み前に停止する
- [x] C26のTaskなし初期解析Compositionを保持し、Finalizerと同じProduction Hostで両機能が成立する

## 対象外

- 新たなFinalizer機能、Force Push、自動Merge、実GitHubへのTest書込み
- Control Plane／Protocol／Webの変更、旧Layoutを並列の実装として残すこと

## 受け入れ条件

- [x] Group Branchの新CommitにFinalizer Sourceと専用Testが含まれ、clean checkoutの`npm run typecheck`で本番呼出元まで検査される
- [x] D1／D1-R1の既受入条件をFake Git／HTTP境界のUnit・Integration Testで同じHeadから再確認できる
- [x] C26初期解析のUnit・Integration TestとRunner標準Test・Buildが同じHeadで成功する
- [x] `git diff --check`が通り、変更PathがWrite Scope内で、既受入C26差分を欠落・上書きしない

## 検証

- [x] Runner `npm run typecheck`、Finalizer／Production Session／初期解析のUnit・Integration Test、`npm run build`、`git diff --check`
- [x] Group Branch Headの`git ls-tree`でSource・Test実体とProduction Hostからの呼出元を確認する

## 実装メモ

過去のD1／D1-R1作業ツリーだけで成功した検証は最終Headの代用にしない。受入済みの安全条件を変える必要が生じた場合は理由と差分をReportで示す。Runtime RootはWorker割当とattempt成果にのみ使用し、他者の未Commit差分を削除しない。

## Coordinator Review

- attempt-01は旧`src/`のD1／D1-R1成果を現行Root配置へ移した15 Path、Typecheck、Unit 324件、Integration 41件、Build、差分checkの成功を報告した。TicketのWrite Scopeを実ファイル名へ補正してReportを回収したが、Runner Group Branch Headは`678682e`のままで、Finalizer Source／TestはGit treeに存在しない。clean checkoutで実差分・同一Snapshotの検証を照合できないためIN_PROGRESSを維持し、15 PathのScope限定commit SHAと同一Headの検証を求めてattempt-02へ戻した。
- attempt-02でRunner Group Branch Head `d504025f930dc0f2d39140602061ed5107a9fc8d`へ15 PathをCommitした。`git show`と`git ls-tree`でSource・専用Testの実体、`main.ts`からProduction Host／FinalizerとC26初期解析の接続、`tsconfig.json`のCompile対象を確認した。変更PathはWrite Scope内で、C26 Base `678682e`からの`git diff --check`は成功。Workerは同一HeadでTypecheck、対象37件、Unit 324件、Integration 41件、Build成功とclean worktreeを報告した。専用TestはSnapshot／staged tree／mode drift、曖昧なPush結果、配送失敗後の同一Result再送を含む。実GitHub書込みは対象外。
