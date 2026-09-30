# AWOP-09-11-R2: 未ログイン時のLogin画面遷移

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 関連親チケット：AWOP-09-11
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.2
- 依頼根拠：2026-09-30の利用者依頼「未ログイン状態の場合自動的にログイン画面にリダイレクト」
- 依存：AWOP-09-11-R1 `DONE`
- 所有Repository：`awop-web`

## 目的

保護されたProject画面を未ログインで開いた場合に、エラー表示のまま留まらず既存の`/login`へ遷移する。

## Write Scope

- `src/app/current-user/CurrentUser.tsx`
- `src/app/current-user/current-user-api.ts`（本人確認の401と403の区別が必要な場合だけ）
- `tests/current-user/**`
- `tests/project-dashboard/render-react-shim.ts`（既存Test HarnessのEffect cleanup対応だけ）
- `src/app/projects/[projectId]/layout.tsx`（共通本人確認との接続が必要な場合だけ）

既存のTest loader／React shimの必要最小限の更新を上記Test Scopeで許可する。製品コードはWorkerが実装し、Coordinatorは正式Ticket・受入を所有する。

## 受け入れ条件

- [x] Project内の保護画面で本人情報の確認が未認証と判定された場合、`router.replace`で`/login`へ遷移する
- [x] 認証済み、読取中、通信失敗・503、Project権限不足を未ログインと誤認して遷移しない
- [x] `/projects`の既存未認証遷移を維持し、公開LandingとLoginを遷移ループにしない
- [x] 遷移はrender中に実行せず、解除済みの古い非同期応答で遷移しない

## 対象外

OAuth／Cookie／Control Plane認可の変更、公開Landingを保護画面へ変更すること、ログイン後の戻り先機能、新しい依存、全画面のAPIに重複した認証処理を追加すること。

## 検証

- [x] 対象Componentの未認証遷移と非遷移の回帰Test
- [x] Web Typecheck、変更Path Lint、Routing変更のBuild
- [x] `git diff --check`

## Coordinator開始確認（2026-09-30）

`/projects`のProjectEntryは既に未認証で`/login`へ遷移する。Project内のLayoutは共通CurrentUserを表示するが、CurrentUserは未認証をエラー表示するだけで留まる。既存の本人API結果を共通箇所で使い、API認可をUIで代用しない。本人APIの401と403の扱いを確認して、一般のProject権限不足を遷移条件にしない。

Group IDはAWOP-09-11-R2。Sessionが使う仕様Branchは`coordination/awop-11-02-c0`。Webは同名の専用Worktreeに、局所`develop`の`1b07b3c7b745095643c99b6839a63e80320411be`をBaseとして割り当てる。Integration targetは`develop`。現在の通常Web Checkoutはcleanで、同ScopeのActive Workerはない。仕様側の他Ticket差分を保持する。

既存の共有React Test HarnessはEffect cleanupを実行しないため、解除後の未認証応答で遷移しないACを検証できなかった。実差分確認後、このHarnessのcleanup対応をScopeへ追加した。新しいHarnessを複製せず、共有Harnessの既存Consumer回帰も確認する。

## Coordinator検証（2026-09-30）

attempt 1のpartial Reportと6ファイルの実差分を確認して回収した。対象CurrentUser Testは14件成功、変更Path Lintと差分検査も成功。本人確認401だけがLayoutの安定したcallbackを通じて`router.replace("/login")`を呼び、403はACCESS_DENIEDとなる。既存activeガードと明示unmount Testで解除後の古い401を無視する。Test Harnessの既存Consumerではcleanupを実行しない既定動作を維持する。公開RouteとProjectEntryの既存遷移は変更しない。

Worker環境の既存依存不足を、利用者が承認した固定lockfileのnpm ciで解消した。ローカル設定のignore-scriptsは維持し、既存の固定Protocol Commit `484ef210d115fae65aadb4438f5fe56e1294a26b`からTypeScriptで生成したdistを検証用node_modulesへ配置した。Coordinatorの最終SnapshotでBuildとその後の`npm run typecheck`は成功。Source／Package／Lockfileは変更せず、Build由来のnext-env.d.ts差分とtsbuildinfoを除去した。Staging反映と実Browser確認は未実施で、本Ticketの局所受入とは区別する。

## Coordinator受入・PR（2026-09-30）

attempt 2のcompleted Reportは追加差分を作らず、上記Evidenceと6ファイルの実差分を照合した。回収後に`_accept`し、正式状態をDONEへ更新した。

利用者承認後、Webの最新`origin/develop`がBase `1b07b3c7b745095643c99b6839a63e80320411be`と一致することを確認した。専用Delivery Branch `delivery/awop-09-11-login-redirect`、Commit `3a94a159b48258b2a925a851e501a626d9b4c1be`から[通常PR #21](https://github.com/awop-work/awop-web/pull/21)を`develop`宛てに作成した。6ファイルのみ、Draftではなく競合なし。Web作業ツリーはclean。CIは開始済みで、Stagingへはまだ反映していない。検証に使った一時Protocol SourceとArchiveは削除済み。

同Headの[Web CI run 36662618023](https://github.com/awop-work/awop-web/actions/runs/36662618023)はCheck成功。Lint、Typecheck、Test、Buildを含む最終CIを確認した。attempt 2通知の再送時点でRuntimeはCLOSED、正式TicketはDONEであり、重複回収はしない。

### PRレビュー指摘対応（2026-09-30）

レビューで、共有React render shimがEffectの依存変更時に前回cleanupを呼ばず、新しいcleanupで上書きする不一致を確認した。`useEffect`で前回cleanupを実行・clearしてから新Effectを登録し、CurrentUser APIとcallbackを差し替えた際に古い401応答が遷移しない回帰Testを追加した。

変更後のCurrentUser Test 15件、Test用TypeScript compile、対象Lint、`git diff --check`が成功した。最新[PR #21 Head `21f96a628d4c8e245431b74778b988f545d6d39b`](https://github.com/awop-work/awop-web/pull/21)の[Web CI run 36664777578](https://github.com/awop-work/awop-web/actions/runs/36664777578)も成功し、Lint、Typecheck、Test、Buildを確認した。Staging反映と実Browser確認は未実施。
