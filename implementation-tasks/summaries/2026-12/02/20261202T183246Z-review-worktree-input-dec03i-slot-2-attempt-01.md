# review-worktree-input-dec03i 実行Summary

- Task: review-worktree-input-dec03i
- Worker: slot-2
- Attempt: 2f51a053-3dc6-4758-8b0d-d11cbc8f8557
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T18:32:46.032Z

## 実行結果

固定版の既存比較と製品呼出しを照合した。Worktree名の導出は比較済み入力で一致する一方、通常サービスからの作成経路と旧Worktreeの引継ぎには差がある。リポジトリRemote正規化とパス検査の全入力については、旧テストとRust製品の同一入力・出力の対照が不足する。

## 変更Path

- なし

## 検証

- git rev-parse 84ab9b8 f25d5bc; git show / git grep: Runnerの旧版84ab9b8とRust版f25d5bcの固定オブジェクトを読み取り、指定範囲のソースとテストを静的に照合した。テストや実環境操作は実行していない。
- 既存比較記録の閲覧: spec:docs/migrations/rust/2026-11-30-parity/worktree-upgrade.md、worktree-upgrade-cases.tsv、initial-analysis-and-runner.mdなどの既存結果を参照した。

## Findings

- 報告（未検証）: 共通の通常経路：旧runtimeからTaskWorktreeLifecycleの作成・再利用に進む。Rustの通常配布サービスではTask Hostが構成されず、その操作に到達しない。条件付きHost構築はrunner f25d5bc:crates/awop-runner/src/runtime.rs:666およびruntime/installed_vm_task.rs:60にある。既存記録spec:docs/migrations/rust/2026-11-30-parity/worktree-upgrade.mdの「通常起動で止まる操作」も同じ結論を示す。これは対象ファイルごとの独立した欠落ではなく、共通の到達経路の差である。
- 報告（未検証）: repository-identity.ts：旧製品ではrunner 84ab9b8:src/runtime/runner-repository-setup.ts:236のcheckLocalRepositorySelectionやrunner-availability-sync.ts:171で選択したローカルRepositoryのRemoteと基準Branchを検証する。旧src/repository/repository-identity.ts:288,587,627,701はRemote正規化、選択検証、相対パス変換を扱い、tests/unit/local-repository-identity.test.ts:82,122,153,186,246,276に正常・拒否・検証順の旧ケースがある。Rustの対応はcrates/awop-runner/src/repository/identity.rs:65のnormalize_remoteとrepository/worktree.rs:344のverify_selection。旧テスト6件の成功記録はspec:docs/migrations/rust/2026-11-30-parity/legacy-suite-results.tsv:612にあるが、それだけではRustとの一致を証明しない。相対パスについては、旧版で受理するRepository直下のA:notes.mdをRustの初期解析が拒否する具体差が、spec:docs/migrations/rust/2026-11-30-parity/initial-analysis-and-runner.md:3,15に記録されている。
- 報告（未検証）: task-worktree-lifecycle-support.ts：旧版のbindingIdentityとderiveTaskWorktreeIdentityは紐付け情報からトークン、Worktree ID、Branch名を導出し、RootにIDを結合する（runner 84ab9b8:src/repository/task-worktree-lifecycle-support.ts:203,232）。Rustはrunner f25d5bc:crates/awop-runner/src/repository/worktree.rs:321,351,448で承認済み紐付けから同じ値と保存先を導く。spec:docs/migrations/rust/2026-11-30-parity/worktree-upgrade.mdの既存比較では旧ProtocolとRust Protocolの計650呼出しで成功・拒否が一致し、成功時の4値も一致した。ただし旧Runnerは紐付けID省略のWorktreeを作成・再利用できるのに、Rustの製品登録では空IDを拒否し、後からIDを与えても導出Branchが異なるため引き継げない。共通関数の一致と製品経路の差は別の判定である。
- 報告（未検証）: task-worktree-path.ts：旧TaskWorktreeLifecycleはrunner 84ab9b8:src/repository/task-worktree-lifecycle.ts:211,239,296で導出パス、RepositoryとRootの境界、対象の実体を検証する。旧src/repository/task-worktree-path.ts:112,154,169,250,385,447はシンボリックリンク、Root境界、Git祖先、絶対パス、ファイルシステム識別、対象状態を検査する。Rustの対応はrunner f25d5bc:crates/awop-runner/src/repository/path.rs:55,88,135,145,217,274とrepository/worktree.rs:321,423。条件付きTask HostのRootはruntime/installed_vm_task.rs:134でRunner状態配下のtask-worktreesに決まり、Worktree IDを結合する。旧tests/unit/task-worktree-input-outcomes.test.ts:10,54とtests/unit/awop-05-08-process-isolation.test.ts:147は検査の根拠だが、それら全ケースの新旧の公開結果は今回確認できていない。
- 報告（未検証）: 保存と復旧：既存の16条件では、紐付けID付き旧Worktreeが変更なし、または未追跡ファイルのみのとき両版で再利用できた。一方、旧版で作ったWorktreeの追跡ファイルに未ステージまたはステージ済み変更があると、旧版は再利用・DIRTY観測でき、RustはWorktreeConflictとなる。変更やindexは保持された（spec:docs/migrations/rust/2026-11-30-parity/worktree-upgrade-cases.tsv:3）。Rustの復旧はrunner f25d5bc:crates/awop-runner/src/repository/worktree.rs:370,404でチェックアウトを検証し、recovery/local.rs:175,200で失敗をWorktreeMismatchに変換する。既存試験は復旧用Git観測までで、実タスクの再開完了は確認していない。

## Follow-up

- repository-identity.tsの旧テスト入力をRust製品の同じ境界に渡し、RemoteのURL・SCP・bare形式、拒否値、Branch不一致、Git失敗について正規化値またはエラーと検証順を対照する。旧相対パステストについても入力、返却相対パスまたは拒否を対応するRustの製品入口で比較する。
- task-worktree-path.tsの旧入力・ファイルシステム条件をRustのWorktree準備入口に対応付け、Root内外、Git祖先、シンボリックリンク、対象の存在・置換について、作成／再利用／拒否とエラーを同じ条件で比較する。通常サービスがTask Hostを構成しない現状では、条件付きHostの結果と通常起動の結果を区別する。
- 旧追跡変更済みWorktreeとID省略Worktreeについて、継続が必要な実データの有無、および承認された環境での受領から再開完了までの結果は未確認。既存のGit観測結果だけで再開成功とは判定できない。
