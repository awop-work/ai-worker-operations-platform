# review-reconnect-worktree-source-closure-dec02 実行Summary

- Task: review-reconnect-worktree-source-closure-dec02
- Worker: slot-1
- Attempt: 260692c3-b4ee-4023-b2da-7bc7c8b27c12
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T12:32:12.788Z

## 実行結果

固定版旧Runner 84ab9b8、Rust Runner f25d5bcと既存比較記録を照合した。8ソースはいずれも実行時exportまたは処理の一部に対応先・証拠があるが、ソース全体の責務を閉じるには不足があるため保留とする。型exportは実行時値として数えていない。通常起動で到達できる処理と、独立ライブラリとしての比較結果は区別した。詳細は各findingsではなく、以下の個別照合に記す。

1. src/finalizer/task-worktree-binding.ts — 保留。値exportのcreateTaskWorktreeFinalizerResolverは所有Worktreeの解決・再検証・内容観測を担う。旧: 同ファイル:31,43,61,97。Rust: crates/awop-runner/src/runtime/installed_finalizer.rs:159,171とrepository/system_worktree/finalizer.rs:112,149,287。tests/unit/task-worktree-prepare-outcomes.test.ts:169はlookup失敗時に後続解決を行わない旧動作を検査。既存のworktree-upgrade.mdは対応先を静的照合したが、HEAD・indexを変えず観測中に作業ファイルだけが変化する条件は未確定。新規Finalizer実行は通常起動のTask Host欠落により到達しない。

2. src/recovery/reconnect-reconcile-cleanup.ts — 保留。7値exportはcleanupSummary、cleanupFailure、hasCleanupBlock、stoppedObservation、isRemoteObservation、isGitOperationReconcileResult、isGitOperationReconcilePortで、停止・破棄の集約と観測値・port検査を担う。旧: 同ファイル:30–142、呼出元reconnect-reconcile.ts。Rust: recovery/cancel_cleanup.rs:77、recovery/installed_cleanup.rs:206。既存のtests/unit/awop-05-09-reconnect-reconcile.test.ts:902ではavailability失敗時にpaused failureを返し成功扱いしない。既存比較では初回pause失敗、待機失敗、停止試行上限の停止・待機回数が一致。ただしinstalled_cleanupはWorktreeを変更せずローカル状態を記録するため、同じ中断状態での破棄結果・通知・型検査を含む全exportの対応は未確定。根拠: worktree-upgrade.md、remaining-sources-observed-in-old-cases.tsv。

3. src/recovery/reconnect-reconcile-input.ts — 保留。23値exportはREQUEST_FIELDS・JOURNAL_RECORD_FIELDS・WORKTREE_BINDING_FIELDS、record/own-property/field検査、6種のport検査、fresh observation・各種ID・request・session parserを含む。旧: 同ファイル:24–279。Rust: recovery/local.rs:43、recovery/reconnect.rs:150、および型付き入力境界。旧試験awop-05-09-reconnect-reconcile.test.ts:902の実測ではrequest/session解析、field検査、複数port検査が間接実行されたが、全23値の不正入力比較ではない。JSのprototype・getter・余分なフィールドや各portの不正形状をRustの通常入口でどう扱うかの個別証拠が不足。型宣言は実行時exportと区別する。

4. src/recovery/reconnect-reconcile.ts — 保留。値export createRunnerReconnectReconcilerはsession・checkpoint・journal・Git/worktree照合、待機、再開承認、取消し後処理を調停する。RunnerReconnectReconcilerは型のみ。旧: 同ファイル:118,426,536,564,589,632,674,687。Rust: recovery/local.rs:43,213、runtime/recovery_session.rs:60、recovery/installed_cleanup.rs:206。既存のrunner-recovery-and-worker-events.mdの22条件では、同一taskの古い非終端記録6条件は旧JOURNAL_MISMATCH・Rust除外、checkpoint後に増えた現executionの開始済み命令1件は旧で再実行候補・RustでJournalMismatch。これは旧reconnectとRust製品Journalおよび抽出した照合処理の比較で、実機の再開全経路ではない。空checkpoint時の待機理由や復旧手順にも差があり、全分岐・保存結果の対応は未完了。

5. src/repository/repository-identity.ts — 保留。値exportは9種のエラーコードとメッセージ、field limits、remote・selection・identityのcheck、相対path変換・正規化、remote正規化、Git identity読取・2種のverify。旧: 同ファイル:17–33,47,158,288,587–714。Rust: repository/identity.rs:65、identity/repository_setup.rs:26、analysis/git_snapshot.rs:194。旧tests/unit/local-repository-identity.test.ts:82,122,153,186,246,276はremote、path、binding、Git失敗などを検査。既存initial-analysis-and-runner.mdでは英字1文字とコロンで始まる相対pathに具体差を確認したが、選択・binding検証順、全エラー・上限・remote形式を同一境界で比較した証拠は不足。型exportは値ではない。

6. src/repository/task-worktree-lifecycle-support.ts — 保留。値exportは11エラーコード、branch/worktree prefix・status・token長、digest・binding identity/fingerprint・derived identity・比較、record/handle/discard target/server payload・安全なJSON・terminal化とtask ID検査。旧: 同ファイル:27–47,69–84,183–186,196–415。Rust: identity/repository_binding.rs:155、repository/worktree.rs:351、protocolの独立ライブラリcrates/awop-protocol/src/rules/common.rs:484。worktree-upgrade.mdではProtocolの名前導出を旧試験由来154呼出しと追加496呼出しで比較し、受否と成功時4値が一致した。ただしJS固有入力等28呼出しは旧側のみ。recordの安全なJSON・terminal状態・全エラーの個別比較は不足し、通常Task Host経由の作成も到達しない。

7. src/repository/task-worktree-path.ts — 保留。MAX_PATH_LENGTHと20関数は絶対path・symlink・root境界・Git祖先・入力検証、canonical path、filesystem/repository identity、target確認を担う。旧: 同ファイル:27,71–447。Rust: repository/path.rs:55,135,145,230,252、repository/worktree.rs:335。旧tests/unit/task-worktree-input-outcomes.test.ts:10,54は検証順・path安全性・.git祖先と欠落entryを検査。既存worktree-upgrade.mdの16条件では旧作成Worktreeのdirty状態等の引継ぎを比較し、追跡ファイル変更時に差を確認した。symlink差替えやfilesystem identity変更の全分岐、エラー順序の同一入力比較は不足。Task作成の通常経路と独立の復旧読取りを区別する。

8. src/transport/finalizer-transport.ts — 保留。値exportはRUNNER_FINALIZER_TRANSPORT_OPERATIONさ

## 変更Path

- なし

## 検証

- git cat-file -t 84ab9b8 / f25d5bc、git show、git grep: 両commitの存在と指定ソース・Rust固定版の該当箇所を読取確認。Gitは一時キャッシュ作成不可の警告を出したが、対象の読取は成功した。
- 既存parity記録と旧テストを読取照合: 既存実測を再利用した。製品実行、環境構築、試験の再実行、外部接続は行っていない。

## Findings

- 報告（未検証）: 固定版Rustの通常サービスではTask Hostが供給されず、Task受領・新規Finalizer取得と実行に進めない。旧src/runtime/remote-cancel-production-host.ts:1559、Rust crates/awop-runner/src/runtime.rs:983,1147、根拠 docs/migrations/rust/2026-11-30-parity/findings.md:17。WorktreeとFinalizerに共通する到達性の欠陥として扱う。
- 報告（未検証）: 同一restore generationでsession IDが変わると、Rustの保存済みFinalizer結果は自動再送対象から外れる。旧src/execution/runner-finalizer-ingress.ts:208、Rust crates/awop-runner/src/runtime/installed_finalizer.rs:45,55–56。既存比較 findings.md:18 は旧版が現在のsessionで再送することを記録している。
- 報告（未検証）: 旧版作成のbinding ID付きWorktreeに追跡ファイルの未ステージまたはステージ済み変更があると、Rustは再利用・復旧観測をWorktreeConflictで拒否する。旧src/repository/task-worktree-lifecycle.ts:317、Rust crates/awop-runner/src/repository/system_worktree.rs:350、repository/worktree.rs:364。worktree-upgrade.mdの独立ローカルGit 16条件で、両版はファイルとindexを保持したが、旧版は再利用できた。

## Follow-up

- Finalizer transportの個別照合を補完する。旧src/transport/finalizer-transport.tsの値exportはRUNNER_FINALIZER_TRANSPORT_OPERATION_KEYとcreateRunnerFinalizerTransportで、command/result検証、digest、sessionを使った配送を担う。Rust候補はcrates/awop-runner/src/transport/finalizer.rs:24とruntime/installed_finalizer.rs:137。旧tests/unit/awop-09-19-c11-finalizer-production-session.test.ts:216,246,293は再接続時再送、identity不一致、再起動後の結果再生を検査。既存runner-finalizer-results.mdは保留送信拒否後の順序差を記録するが、親CLI試験は配送完了を実証しておらず、全入力・結果と通常起動の完走は未照合。型exportは実行時値ではない。
- 各保留項目について、既存の固定版と既存実測を使い、未対応export・入力分岐・保存結果をソースごとに追跡する。追加実測や環境構築が必要な場合は本タスクの制約を変更した別途依頼が必要。
