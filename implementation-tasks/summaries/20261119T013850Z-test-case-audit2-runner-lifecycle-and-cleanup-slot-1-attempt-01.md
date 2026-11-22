# test-case-audit2-runner-lifecycle-and-cleanup 実行Summary

- Task: test-case-audit2-runner-lifecycle-and-cleanup
- Worker: slot-1
- Attempt: 9e0edf37-6494-4f3f-9a64-70a411d83073
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T01:38:50.379Z

## 実行結果

固定コミット 8b19f239580201c5b686fb65d7850c9439cbde6f の指定37宣言を静的に照合した。35宣言は残し、2宣言は既存テストを代替として削除可能と判断した。テストは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/runner-app-uninstall.test.ts|80|残す|解除確認後の実ファイル・LaunchAgent・対象Credential削除、ユーザーデータ保護と再実行を一連で検証する。欠けると削除範囲の逸脱や誤ったCredential削除を見逃す。|tests/unit/runner-app-uninstall.test.ts:80、src/runtime/runner-app-uninstall.ts:85、src/installation/installation-lifecycle.ts:733、spec/requirements/05-local-runner.md:70: 静的照合
- CASE|tests/unit/runner-app-uninstall.test.ts|102|残す|停止・plist削除・Credential削除の各失敗時に成功を報告せず、必要な状態を残して再試行する。失敗後の早すぎる削除や復旧不能を検出する。|tests/unit/runner-app-uninstall.test.ts:102、src/installation/installation-lifecycle.ts:733、spec/requirements/05-local-runner.md:70: 静的照合
- CASE|tests/unit/runner-app-uninstall.test.ts|122|残す|削除対象Credentialが既にない場合と登録自体がない場合を区別し、後者で推測したIdentityを削除しない。誤ったCredential削除や結果表示を防ぐ。|tests/unit/runner-app-uninstall.test.ts:122、src/runtime/runner-app-uninstall.ts:80、tests/unit/runner-app-uninstall.test.ts:80: 静的照合
- CASE|tests/unit/runner-app-uninstall.test.ts|140|残す|破損した登録・保留・確認記録や各種リンクを停止・Credential操作前に拒否する。外部ディレクトリや別Identityへの操作を防ぐ。|tests/unit/runner-app-uninstall.test.ts:139、src/installation/installation-lifecycle.ts:678、src/runtime/runner-app-uninstall.ts:50、spec/requirements/05-local-runner.md:70: 静的照合
- CASE|tests/unit/runner-app-uninstall.test.ts|180|残す|実行中モジュール自身を含む配布物の削除後も別プロセスが終了結果を返すことを検証する。遅延ロード等による途中失敗を通常のインプロセス試験では検出できない。|tests/unit/runner-app-uninstall.test.ts:180、src/runtime/runner-app-uninstall.ts:85、src/installation/installation-lifecycle.ts:771: 静的照合
- CASE|tests/unit/runner-app-uninstall.test.ts|203|残す|停止中に登録先が変更された場合、新しい登録と配布物を残しCredentialを削除しない。別Runnerの登録破壊を防ぐ。|tests/unit/runner-app-uninstall.test.ts:203、src/runtime/runner-app-uninstall.ts:64、src/runtime/runner-app-uninstall.ts:88: 静的照合
- CASE|tests/unit/runner-app-uninstall.test.ts|225|残す|配布物とstateが既に消え、currentだけがdanglingになった中断後も完了・再実行できる。削除途中の復旧不能を防ぐ。|tests/unit/runner-app-uninstall.test.ts:225、src/installation/installation-lifecycle.ts:714、tests/unit/runner-app-uninstall.test.ts:80: 静的照合
- CASE|tests/unit/runner-app-uninstall.test.ts|240|残す|内部CLIへ任意パスを渡した場合に拒否し、そのパスを保持して出力にも漏らさない。呼出境界での任意対象削除を防ぐ。|tests/unit/runner-app-uninstall.test.ts:240、src/runtime/main.ts:1548、src/installation/installation-lifecycle.ts:174: 静的照合
- CASE|tests/unit/runner-app-uninstall.test.ts|254|残す|解除未確認というlifecycleの直接入力でCredentialと登録・配布物を保持する。HTTP応答の変換以前に、削除順序の安全境界を検証する。|tests/unit/runner-app-uninstall.test.ts:254、src/installation/installation-lifecycle.ts:753、tests/unit/runner-app-uninstall.test.ts:272、spec/requirements/05-local-runner.md:70: 静的照合
- CASE|tests/unit/runner-app-uninstall.test.ts|272|残す|解除確認と扱えない複数HTTP応答で保留登録と配布物を保持し再試行する。誤って成功扱いすると認証情報とローカル状態を失う。|tests/unit/runner-app-uninstall.test.ts:272、src/runtime/runner-app-uninstall.ts:101、spec/requirements/05-local-runner.md:70: 静的照合
- CASE|tests/unit/runner-app-uninstall.test.ts|287|残す|解除応答紛失時には同じbindingで再照会し、確認後のCredential削除失敗では再解除しない。復旧不能や不要な再送を検出する。|tests/unit/runner-app-uninstall.test.ts:287、src/runtime/runner-app-uninstall.ts:101、spec/requirements/05-local-runner.md:70: 静的照合
- CASE|tests/unit/runner-app-uninstall.test.ts|313|残す|解除確認とCredential削除後に配布物削除が失敗した場合、確認記録からCredential再読込・再送なしで復旧する。失効済みCredentialへの依存による復旧不能を防ぐ。|tests/unit/runner-app-uninstall.test.ts:313、src/runtime/runner-app-uninstall.ts:101、src/installation/installation-lifecycle.ts:762: 静的照合
- CASE|tests/unit/runner-app-uninstall.test.ts|341|残す|解除前のCredential取得が失敗した場合、サーバーへ送信せず保留登録と配布物を保持する。確認不能のまま削除する故障を検出する。|tests/unit/runner-app-uninstall.test.ts:341、src/runtime/runner-app-uninstall.ts:101、spec/requirements/05-local-runner.md:70: 静的照合
- CASE|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts|124|残す|不正な製品・プラットフォーム・バージョン・署名メタデータを変更前に拒否する。誤った配布物の選択やLaunchAgent登録を防ぐ。|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:124、src/installation/installation-lifecycle.ts:233、spec/requirements/05-local-runner.md:34: 静的照合
- CASE|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts|153|残す|正常installでcurrent、CLI導線、LaunchAgentとPAUSED結果が揃う。部分的な配置成功による利用不能を検出する。|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:153、src/installation/installation-lifecycle.ts:554、src/installation/installation-lifecycle.ts:355: 静的照合
- CASE|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts|195|残す|初回起動の応答が不明な場合、停止確認前に稼働中かもしれない配布物を削除しない。停止成功と失敗の両方、および後の復旧を検証する。|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:195、src/installation/installation-lifecycle.ts:554: 静的照合
- CASE|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts|242|残す|App installは登録前にサービスを起動せず、登録後に停止確認を経て開始する。未登録状態の早期起動を防ぐ。|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:242、src/installation/installation-lifecycle.ts:554、src/installation/installation-lifecycle.ts:602: 静的照合
- CASE|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts|257|残す|再起動前の停止確認が失敗するとbootstrapせずcurrentを保持し、その後再試行できる。二重起動と復旧不能を防ぐ。|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:257、src/installation/installation-lifecycle.ts:602: 静的照合
- CASE|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts|283|残す|配布物内の相対symlinkをversion配置後も解決可能に保つ。コピー時のリンク変換によるCLI起動不能を検出する。|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:283、src/installation/installation-lifecycle.ts:320: 静的照合
- CASE|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts|346|残す|更新後の起動失敗時に旧currentと旧stateを復元し、新版を除去する。migration後の失敗で設定や稼働可能な旧版を失う故障を検出する。|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:346、src/installation/installation-lifecycle.ts:618、spec/requirements/05-local-runner.md:68: 静的照合
- CASE|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts|417|削除可|正常解除後の対象配布物・state削除、Credential削除、停止、ユーザーRepository保持はApp経路の代替テストが実ファイルと実LaunchAgent処理で確認する。lifecycle固有のpreviousVersion値は製品上の安全境界を追加しない。|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:417、tests/unit/runner-app-uninstall.test.ts:80、src/runtime/runner-app-uninstall.ts:85、src/installation/installation-lifecycle.ts:733: 静的照合
- CASE|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts|476|残す|compositionを通したinstall・migration・uninstallで、対象bindingからCredential Identityを構成し解除へ接続する。個別lifecycle試験では配線の誤りを検出できない。|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:476、src/runtime/installation-composition.ts:118、src/runtime/installation-composition.ts:136: 静的照合
- CASE|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts|565|残す|Credential不在は許容しアクセス拒否と例外は失敗させ、例外詳細を外へ出さない。App試験の通常の失敗戻り値だけでは例外の秘匿を代替できない。|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:565、tests/unit/runner-app-uninstall.test.ts:102、tests/unit/runner-app-uninstall.test.ts:122: 静的照合
- CASE|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts|608|削除可|stateがユーザーRepositoryへのsymlinkの場合に停止とCredential削除の前に拒否し外部データを保護する条件はApp経路のstate-linkケースが同じlifecycle境界を通って確認する。|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:608、tests/unit/runner-app-uninstall.test.ts:139、src/installation/installation-lifecycle.ts:678、src/runtime/runner-app-uninstall.ts:85: 静的照合
- CASE|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts|635|残す|更新時はサービス終了を待ってsocketを閉じてから設定を保存する。停止通知だけでsnapshotすると稼働中stateやsocketのコピーに失敗する。|tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:635、src/installation/installation-lifecycle.ts:429、src/installation/installation-lifecycle.ts:618、spec/requirements/05-local-runner.md:68: 静的照合
- CASE|tests/unit/task-worktree-prepare-outcomes.test.ts|11|残す|不正入力はGit前に拒否し、予期しない例外は握りつぶさない。誤入力によるGit操作や異常の誤分類を防ぐ。|tests/unit/task-worktree-prepare-outcomes.test.ts:11、src/repository/task-worktree-lifecycle.ts:196: 静的照合
- CASE|tests/unit/task-worktree-prepare-outcomes.test.ts|70|残す|対象branchが既存ならworktree add前に競合として停止する。既存branchへの意図しない操作や衝突を防ぐ。|tests/unit/task-worktree-prepare-outcomes.test.ts:70、src/repository/task-worktree-lifecycle.ts:196、spec/requirements/04-workflow.md:188: 静的照合
- CASE|tests/unit/task-worktree-prepare-outcomes.test.ts|78|残す|一度発行したworktreeが消えた後にprepareを再実行しても再作成しない。作業差分の消失を新規作成で隠す故障を防ぐ。|tests/unit/task-worktree-prepare-outcomes.test.ts:78、src/repository/task-worktree-lifecycle.ts:312、spec/requirements/05-local-runner.md:119: 静的照合
- CASE|tests/unit/task-worktree-prepare-outcomes.test.ts|99|残す|Git書込み中にworktree rootの同一性が不明になった場合、成功や有効な記録を発行しない。別の場所への操作を正常な準備と誤認しないために必要。|tests/unit/task-worktree-prepare-outcomes.test.ts:99、src/repository/task-worktree-lifecycle.ts:403、tests/unit/task-worktree-prepare-outcomes.test.ts:122: 静的照合
- CASE|tests/unit/task-worktree-prepare-outcomes.test.ts|108|残す|Gitが作成後に失敗を返す場合と例外を投げる場合、次回は実状態を照合して再利用し二重addしない。通知紛失後の重複操作を防ぐ。|tests/unit/task-worktree-prepare-outcomes.test.ts:107、src/repository/task-worktree-lifecycle.ts:378、tests/unit/task-worktree-prepare-outcomes.test.ts:78: 静的照合
- CASE|tests/unit/task-worktree-prepare-outcomes.test.ts|122|残す|Git add直前にrootが置換された場合は書込みを行わない。書込み後に置換が判明する99行とは防止する段階が異なる。|tests/unit/task-worktree-prepare-outcomes.test.ts:122、tests/unit/task-worktree-prepare-outcomes.test.ts:99、src/repository/task-worktree-lifecycle.ts:378: 静的照合
- CASE|tests/unit/task-worktree-prepare-outcomes.test.ts|131|残す|不正・未登録Taskへの参照と終端遷移をGitなしで拒否または空として返す。存在しないTaskの誤操作を防ぐ。|tests/unit/task-worktree-prepare-outcomes.test.ts:131、src/repository/task-worktree-lifecycle.ts:575: 静的照合
- CASE|tests/unit/task-worktree-prepare-outcomes.test.ts|147|残す|完了・取消の再送は同じ結果を返し、逆方向の遷移は拒否して自動削除しない。重複通知や競合する終端操作から作業を保護する。|tests/unit/task-worktree-prepare-outcomes.test.ts:147、src/repository/task-worktree-lifecycle.ts:575、spec/requirements/05-local-runner.md:106: 静的照合
- CASE|tests/unit/task-worktree-prepare-outcomes.test.ts|169|残す|finalizerのTask検索が失敗した場合に能力解決へ進まず安全停止する。無効なTaskに対する後続操作を防ぐ。|tests/unit/task-worktree-prepare-outcomes.test.ts:169、src/finalizer/task-worktree-binding.ts:49: 静的照合
- CASE|tests/unit/task-worktree-prepare-outcomes.test.ts|180|残す|不正・不在・終端Taskと置換されたworktreeを実行境界で拒否し、発行済み境界も再検証する。作業先のすり替えや取消後の実行を防ぐ。|tests/unit/task-worktree-prepare-outcomes.test.ts:180、src/repository/task-worktree-lifecycle.ts:482、spec/requirements/05-local-runner.md:125: 静的照合
- CASE|tests/unit/task-worktree-prepare-outcomes.test.ts|203|残す|発行元が正規lifecycleでない偽造境界を、偽のvalidateを実行せず拒否し、取消後の正規境界も無効化する。検証能力の偽装を防ぐ。|tests/unit/task-worktree-prepare-outcomes.test.ts:203、src/repository/task-worktree-lifecycle.ts:115、src/finalizer/task-worktree-binding.ts:52: 静的照合
- CASE|tests/unit/task-worktree-prepare-outcomes.test.ts|222|残す|準備後・初回境界発行前の同じパスへの置換を拒否し、prepareでも再作成しない。180行の発行済み境界の検証とは異なる時点のすり替えを検出する。|tests/unit/task-worktree-prepare-outcomes.test.ts:222、tests/unit/task-worktree-prepare-outcomes.test.ts:180、src/repository/task-worktree-lifecycle.ts:482: 静的照合

## Findings

- 報告（未検証）: 削除可能とした417行と608行は、それぞれrunner-app-uninstall.test.tsの80行と140行を残すことが前提。
- 報告（未検証）: 判定は指定コミットの静的な照合に基づく。テストや実Appは実行していない。

## Follow-up

- なし
