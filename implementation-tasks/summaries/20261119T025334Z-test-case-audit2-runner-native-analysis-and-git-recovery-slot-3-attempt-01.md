# test-case-audit2-runner-native-analysis-and-git-recovery 実行Summary

- Task: test-case-audit2-runner-native-analysis-and-git-recovery
- Worker: slot-3
- Attempt: 26338206-f88c-4a6e-b0c8-a1accd9d320a
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-19T02:53:34.371Z

## 実行結果

固定コミットを確認し、指定された23宣言のうち22宣言は残すと判断した。Acceptance loaderの1宣言は、許可された読取範囲だけでは代替の有無を確定できず未判定とした。テストや実Appは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/runner-app-removal.test.ts|177|残す|ローカル削除の成功後に対象アプリを移し、実行ファイル削除後も再試行できる必要がある。失敗すると削除が途中で止まるか対象外を巻き込む|native/runner-onboarding.swift:691、tests/unit/runner-app-removal.test.ts:177、tests/unit/runner-onboarding-uninstall.test.ts:94: 読取照合
- CASE|tests/unit/runner-app-removal.test.ts|208|残す|署名済みコピーと改変コピーの識別、および実Trashへの移動が壊れると対象外アプリを削除し得る。177行のテストは実署名検証の代替ではない|native/runner-onboarding.swift:764、tests/unit/runner-app-removal.test.ts:177、tests/unit/runner-app-removal.test.ts:208、spec/requirements/13-decisions.md:123: 読取照合。macOSと明示的な署名済みfixtureが必要
- CASE|tests/unit/runner-repository-setup-ui.test.ts|85|残す|明示確認、失敗後の入力保持、操作中の制御が壊れると誤認可や再設定不能につながる。Git統合テストはAppKit操作を通らない|native/runner-onboarding.swift:807、tests/unit/runner-repository-setup-ui.test.ts:85、tests/integration/runner-repository-setup.test.ts:13: 読取照合
- CASE|tests/unit/runner-onboarding-uninstall.test.ts|94|残す|確認取消、処理中、失敗後再試行の操作が壊れると意図しない削除や復旧不能につながる。アプリ削除テストは主にファイル処理を検証する|native/runner-onboarding.swift:518、tests/unit/runner-onboarding-uninstall.test.ts:94、tests/unit/runner-app-removal.test.ts:177: 読取照合
- CASE|tests/unit/runner-onboarding-finish-button.test.ts|189|残す|登録・起動中や失敗時に終了操作が誤って有効になると設定途中で閉じられ、成功後の終了がRunner常駐処理まで止めると利用できなくなる|native/runner-onboarding.swift:240、native/runner-onboarding.swift:297、native/runner-onboarding.swift:372、tests/unit/runner-onboarding-finish-button.test.ts:189: 読取照合
- CASE|tests/unit/runner-onboarding-edit-menu.test.ts|105|残す|編集メニューの実際のaction配送が壊れると入力欄、とくに安全な入力欄で標準ショートカットを使えない。メニュー文字列の存在だけでは代替できない|native/runner-onboarding.swift:177、tests/unit/runner-onboarding-edit-menu.test.ts:55、tests/unit/runner-onboarding-edit-menu.test.ts:91: 読取照合
- CASE|tests/unit/runner-first-setup-ai.test.ts|41|残す|未登録の初回画面からAI設定へ進めない、または選択を保存できないと初期設定が滞る。別テストは設定アクション単体であり初回画面の入口を通らない|native/runner-onboarding.swift:122、native/runner-ai-agent.swift:81、tests/unit/runner-ai-agent-ui.test.ts:44、tests/unit/runner-first-setup-ai.test.ts:41: 読取照合
- CASE|tests/unit/runner-ai-agent-ui.test.ts|44|残す|GUIの状態取得またはClaude選択時のCLI引数が壊れると選択したプロバイダーを保存できない。初回設定テストはCodex選択を通す|native/runner-ai-agent.swift:78、tests/unit/runner-first-setup-ai.test.ts:49、tests/unit/runner-ai-agent-ui.test.ts:44: 読取照合
- CASE|tests/integration/runner-repository-setup.test.ts|13|残す|実Gitで検査したRepositoryの認可と永続化後の再解決が壊れると別Repositoryを認可するか解析できない。UIテストは実Gitと永続化を通らない|src/runtime/runner-repository-setup.ts:189、tests/integration/runner-repository-setup.test.ts:43、tests/unit/runner-repository-setup-ui.test.ts:85: 読取照合
- CASE|tests/unit/awop-05-06-pr76-review.test.ts|87|残す|Journalの各状態に許されるフィールドの組合せが崩れると、不完全なIntentやResultを復旧時の事実として扱い得る。近い状態検証は正常状態とID欠落を主に確認する|src/journal/operation-journal.ts:662、tests/unit/awop-05-06-pr76-review.test.ts:95、tests/unit/awop-05-06-operation-journal.test.ts:70: 読取照合
- CASE|tests/unit/awop-05-06-pr76-review.test.ts|107|残す|Intent前のResult記録や状態の逆行を許すと外部操作の実施状況が曖昧になり安全な再実行判断を損なう。隣接テストは副作用前のIntent永続化を主に確認する|src/journal/operation-journal.ts:439、src/journal/operation-journal.ts:471、tests/unit/awop-05-06-intent-result-lifecycle.test.ts:55、tests/unit/awop-05-06-pr76-review.test.ts:107: 読取照合
- CASE|tests/unit/awop-05-06-pr76-review.test.ts|137|残す|保存済みJournalの不正な状態とフィールドの組合せを復元時に受け入れると、復旧が不正な履歴に基づく。87行は直接parserを呼び、保存データの読込経路は通らない|tests/unit/awop-05-06-pr76-review.test.ts:87、tests/unit/awop-05-06-pr76-review.test.ts:137、src/journal/operation-journal.ts:31: 読取照合
- CASE|tests/integration/awop-04-13-initial-impact-supervisor.test.ts|10|残す|Host経由の結果ファイルでnonce・参照・symlink検証が壊れると別結果や不正な参照を提案として受理し得る。正常時も子プロセスの結果を通す|src/initial-analysis/semantic-supervisor.ts:83、src/initial-analysis/semantic-supervisor.ts:114、tests/integration/awop-04-13-initial-impact-supervisor.test.ts:10: 読取照合
- CASE|tests/integration/awop-04-13-initial-impact-supervisor.test.ts|21|残す|Claudeのread-only能力不足を拒否しないと未対応のSupervisorを起動し得る。ただしowner不一致の入力もClaudeを選ぶため、owner検査を除去しても別理由で失敗し得る。owner不一致はCodex選択で独立に検証する必要がある|src/initial-analysis/semantic-supervisor.ts:51、tests/integration/awop-04-13-initial-impact-supervisor.test.ts:21: 読取照合。owner拒否の検証には不足あり
- CASE|tests/integration/awop-04-13-initial-impact-supervisor.test.ts|24|残す|別Runner、Task付き、既存提案、未確認項目または未解決呼出を含むdraftで選択・起動すると不適格な解析を進め得る。21行はこれらを検証しない|src/initial-analysis/semantic-supervisor.ts:54、tests/integration/awop-04-13-initial-impact-supervisor.test.ts:24、tests/integration/awop-04-13-initial-impact-supervisor.test.ts:21: 読取照合
- CASE|tests/unit/initial-analysis/static-code-graph-worker.test.ts|5|残す|重い解析がメインスレッドを塞ぐとtimerを必要とするRunner処理が遅延する。成功・構文失敗後のworker終了も確認する|src/initial-analysis/generic-git-analyzer.ts:206、src/initial-analysis/static-code-graph-worker.ts:31、tests/unit/initial-analysis/static-code-graph-worker.test.ts:5: 読取照合
- CASE|tests/unit/initial-analysis/static-code-graph-worker.test.ts|41|残す|解析上限超過時に適切な失敗を返さない、またはworkerが残ると大規模Repositoryで解析や資源解放が破綻する。5行は上限超過を扱わない|src/initial-analysis/static-code-graph-worker.ts:39、tests/unit/initial-analysis/static-code-graph-worker.test.ts:41、tests/unit/initial-analysis/static-code-graph-worker.test.ts:5: 読取照合
- CASE|tests/integration/awop-10-05-c1-runner-reconcile-git-waiting.test.ts|38|残す|再接続時のHEAD、branch、worktree、変更内容の実Git観測が誤ると異なる状態から再開し得る。通知再照合テストはGit観測をスタブ化している|src/repository/task-worktree-git.ts:228、tests/integration/awop-10-05-c1-runner-reconcile-git-waiting.test.ts:38、tests/integration/awop-09-02-git-notification-reconcile.test.ts:175: 読取照合
- CASE|tests/integration/awop-10-05-c1-runner-reconcile-git-waiting.test.ts|99|残す|変更ファイルのハッシュ失敗を削除と誤認すると不明な状態で再開し得る一方、Gitで確認した削除を失敗扱いすると復旧できない|src/repository/task-worktree-git.ts:132、src/repository/task-worktree-git.ts:157、tests/integration/awop-10-05-c1-runner-reconcile-git-waiting.test.ts:99: 読取照合
- CASE|tests/unit/functional-boundary-identity.test.ts|6|残す|Worktree lifecycleの形だけをコピーした偽オブジェクトを受け入れると検証済みbindingに基づく境界を迂回し得る|src/repository/task-worktree-lifecycle.ts:612、src/repository/task-worktree-lifecycle.ts:618、src/repository/task-worktree-lifecycle.ts:628、src/runtime/remote-cancel-production-host.ts:1499: 読取照合
- CASE|tests/integration/awop-10-05-c0-runner-reauth-credential.test.ts|46|残す|restore generation不一致後に旧credentialのままTaskを配送するか、再認証後に新sessionで復帰できないと安全性または可用性を損なう|src/transport/transport-session.ts:556、src/transport/transport-session.ts:602、tests/integration/awop-10-05-c0-runner-reauth-credential.test.ts:97: 読取照合
- CASE|tests/integration/awop-09-02-git-notification-reconcile.test.ts|95|残す|Git結果の通知喪失後、再接続で新sessionを使った報告やJournal更新が壊れると結果が未確定のまま残る。unit側は個々のreconcilerを扱う。このテスト自体は実Git副作用の実行回数を直接数えていない|src/recovery/reconnect-reconcile.ts:966、tests/integration/awop-09-02-git-notification-reconcile.test.ts:202、tests/unit/awop-09-02-git-notification-reconcile.test.ts:108、spec/requirements/09-interface-and-artifacts.md:123: 読取照合
- CASE|tests/acceptance/shared-control-plane-loader.test.ts|6|未判定|Control Planeのcompiled moduleとexportをloader経由で解決できないと境界acceptanceの準備が失敗する。production compositionにもloader利用はあるが、同じ4 moduleのexportを実環境で確認する代替が実行されるか、許可範囲内の証拠だけでは確定できない|tests/acceptance/shared-control-plane-loader.test.ts:6、tests/integration/parent-cli-task-gate/parent-cli-production-composition.ts:333、tests/integration/parent-cli-task-gate/parent-cli-production-composition.ts:584: 代替となるacceptance実行入口と対象moduleの確認が不足

## Findings

- 報告（未検証）: HEADは指定された8b19f239580201c5b686fb65d7850c9439cbde6fと一致した。
- 報告（未検証）: 通常のnpm testはunitを収集し、integrationは別コマンドである。CIにはintegration実行がある（package.json:15、package.json:23、.github/workflows/ci.yml:85）。
- 報告（未検証）: Supervisorのowner不一致ケースはClaude拒否と交絡しており、テストを残す判断はowner検査が十分に検証されていることを意味しない。
- 報告（未検証）: 署名済みアプリのケースはmacOS上でも環境変数によるfixture指定がなければskipされる。

## Follow-up

- Acceptance loaderの削除可否には、承認されたControl Planeの対象snapshotと、同じmoduleおよびexportを実際にロードする代替acceptanceの実行経路を照合する必要がある。
