# test-case-audit2-runner-git-reconcile-and-workflow 実行Summary

- Task: test-case-audit2-runner-git-reconcile-and-workflow
- Worker: slot-1
- Attempt: 8443e77e-2c72-4385-9ffc-1bc37c6d8c7d
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-19T02:29:53.969Z

## 実行結果

固定コミットの指定34宣言を読み取り専用で照合した。33宣言は検証対象として残す判断、1宣言は到達可能性の根拠不足により未判定とした。削除可能と断定できる重複は確認していない。テストや実装は実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/approved-plan-runner.test.ts|87|残す|両CLIの承認後に同一コマンドが再配信されると、提案の同一性とCLI再実行防止が必要。破綻すると計画が変化または二重生成される|tests/unit/approved-plan-runner.test.ts:87; src/runtime/cli-adapters/local-cli-adapter.ts:763; requirements/09-interface-and-artifacts.md:113: 確認
- CASE|tests/unit/approved-plan-runner.test.ts|104|残す|承認状態、Request・Contractの版または本文が不一致の際に計画を安全停止する。古い承認を利用すると未承認の計画が通る|tests/unit/approved-plan-runner.test.ts:98; src/runtime/cli-adapters/approved-plan-context.ts:27; requirements/09-interface-and-artifacts.md:136: 確認
- CASE|tests/unit/approved-plan-runner.test.ts|110|残す|認証済み取得元や所有者・同意がない場合、取得中に所有権やSessionが変わった場合に停止する。誤ると権限外または古い文脈で計画する|tests/unit/approved-plan-runner.test.ts:108; src/runtime/cli-adapters/local-cli-adapter.ts:633; src/transport/conversation-transport-http.ts:592: 確認
- CASE|tests/unit/approved-plan-runner.test.ts|119|残す|CLIが不正なEvidence、範囲外・秘密情報、別操作のResultを返した場合に拒否する。誤修復すると不正な提案や情報漏えいにつながる|tests/unit/approved-plan-runner.test.ts:115; src/runtime/cli-adapters/approved-plan-context.ts:59; src/runtime/cli-adapters/local-cli-adapter.ts:763: 確認
- CASE|tests/unit/approved-plan-runner.test.ts|126|残す|承認文脈のHTTP取得中にSessionが変化した場合、古い応答を受理しない。通常取得のPOST先と識別情報も確認する。104・110はこのHTTP境界を同じ形では検証しない|tests/unit/approved-plan-runner.test.ts:126; src/transport/conversation-transport-http.ts:592: 確認
- CASE|tests/unit/approved-plan-runner.test.ts|146|残す|両CLIが完全なResultを返す場合、その識別情報を維持する。再生成や置換でResultの照合が壊れる|tests/unit/approved-plan-runner.test.ts:146; src/runtime/cli-adapters/approved-plan-context.ts:59: 確認
- CASE|tests/unit/approved-plan-runner.test.ts|157|残す|カスタムserializerが認証済み入力を省略しても秘密情報・絶対パス・相対脱出をCLI起動前に検出する。失敗すると機密やローカル情報が外部CLIへ渡り得る|tests/unit/approved-plan-runner.test.ts:154; src/runtime/cli-adapters/local-cli-adapter.ts:658; src/runtime/cli-adapters/local-cli-adapter.ts:716: 確認
- CASE|tests/unit/approved-plan-runner.test.ts|173|残す|既定Claude設定で承認計画時のツール制限とMCP無効化が失われると、計画段階で意図しない外部作用が可能になる。fixtureを介した既定引数の検証が必要|tests/unit/approved-plan-runner.test.ts:173; src/runtime/cli-adapters/approved-plan-context.ts:56: 確認
- CASE|tests/unit/approved-plan-runner.test.ts|199|残す|両CLIのplannedImpactが提案とJournal再生を通過する際、内容が欠落・変化すると後続の影響評価に誤った情報を渡す。87はplannedImpactを含まない|tests/unit/approved-plan-runner.test.ts:188; tests/unit/approved-plan-runner.test.ts:199; src/runtime/cli-adapters/approved-plan-context.ts:86: 確認
- CASE|tests/unit/approved-plan-runner.test.ts|217|残す|plannedImpactのProject・Repository・Evidence・状態が不正な場合に拒否する。失敗すると承認外の影響が提案へ混入する|tests/unit/approved-plan-runner.test.ts:209; src/runtime/cli-adapters/approved-plan-context.ts:86: 確認
- CASE|tests/unit/awop-09-02-git-notification-reconcile.test.ts|108|残す|保存済みGit結果を実状態確認後に通知し、通知済み再照合では再通知しない。失敗すると結果消失や不要な重複通知が起こる。Git副作用の再実行防止も別に確認する|tests/unit/awop-09-02-git-notification-reconcile.test.ts:108; src/repository/git-operation-reconcile.ts:111; src/repository/git-operation-reconcile.ts:244; requirements/09-interface-and-artifacts.md:121: 確認
- CASE|tests/unit/awop-09-02-git-notification-reconcile.test.ts|163|残す|保存結果と観測したGit状態が不一致の場合、通知せず再開を止める。誤って成功扱いすると不明な外部状態を確定する|tests/unit/awop-09-02-git-notification-reconcile.test.ts:163; src/repository/git-operation-reconcile.ts:111; requirements/09-interface-and-artifacts.md:123: 確認
- CASE|tests/unit/awop-09-02-git-notification-reconcile.test.ts|189|残す|結果通知に失敗した後、未通知を維持して再作成したreconcilerから通知を再試行する。誤って通知済みにすると結果が失われる|tests/unit/awop-09-02-git-notification-reconcile.test.ts:189; src/repository/git-operation-reconcile.ts:244; src/repository/git-operation-reconcile.ts:256: 確認
- CASE|tests/unit/awop-09-02-git-notification-reconcile.test.ts|228|残す|観測失敗または通知済み状態の永続化失敗で復旧を止める。特に送信成功後の保存失敗は189の送信失敗と異なり、再通知の可能性を持つ|tests/unit/awop-09-02-git-notification-reconcile.test.ts:228; src/repository/git-operation-reconcile.ts:111; src/repository/git-operation-reconcile.ts:256: 確認
- CASE|tests/unit/awop-09-02-git-notification-reconcile.test.ts|265|残す|不正なreport入力のエラーを固定文にし、通信エラーは呼び出し側へ伝える。失敗すると内部詳細漏えいや再送判断の破綻が起こる|tests/unit/awop-09-02-git-notification-reconcile.test.ts:265; src/repository/git-operation-report.ts:1: 確認
- CASE|tests/unit/awop-09-02-git-notification-reconcile.test.ts|294|残す|結果未保存のSTARTED操作を観測し、結果を保存してから通知する。保存失敗時に通知すると回復可能な記録が残らず、Git操作の無条件再実行も危険になる|tests/unit/awop-09-02-git-notification-reconcile.test.ts:294; src/repository/git-operation-reconcile.ts:162; src/repository/git-operation-reconcile.ts:173; requirements/09-interface-and-artifacts.md:121: 確認
- CASE|tests/unit/awop-09-02-git-notification-reconcile.test.ts|344|残す|通知を現Sessionと操作識別情報を持つEnvelopeに構成する。誤ると再接続後の結果を誤ったSessionや操作に結び付ける|tests/unit/awop-09-02-git-notification-reconcile.test.ts:344; src/repository/git-operation-report.ts:1: 確認
- CASE|tests/integration/awop-04-13-runner-workflow.test.ts|37|残す|実Worktreeで成功・失敗する検証の結果をHTTP再送・Journal再生する。結果IDや証拠が変化すると別操作と誤認し、重複実行や結果消失につながる|tests/integration/awop-04-13-runner-workflow.test.ts:37; tests/integration/awop-04-13-runner-workflow.test.ts:143; src/runtime/task-workflow-results.ts:1: 確認
- CASE|tests/integration/awop-04-13-runner-workflow.test.ts|272|残す|Worktree内容の測定と実装結果・検証中の変更を照合する。偽の内容IDや変更後の検証を受け入れると、検証していない差分が承認され得る|tests/integration/awop-04-13-runner-workflow.test.ts:272; src/runtime/task-workflow-host.ts:182; src/runtime/task-workflow-host.ts:365: 確認
- CASE|tests/integration/awop-04-13-runner-workflow.test.ts|355|残す|読み取り専用Claudeや不一致のWorktree識別情報でチャネル作成前に止める。失敗すると誤った作業領域でCLIを実行し得る|tests/integration/awop-04-13-runner-workflow.test.ts:355; src/runtime/task-workflow-dispatch.ts:36; src/runtime/task-workflow-host.ts:324: 確認
- CASE|tests/integration/awop-04-13-runner-workflow.test.ts|389|残す|既存形式のWorktreeを再利用しCheckpoint Git情報を保つ。移行後に不一致や上書きが起きると再開できない、または誤った状態から再開する|tests/integration/awop-04-13-runner-workflow.test.ts:389; src/repository/task-worktree-lifecycle.ts:317; requirements/13-decisions.md:25: 確認
- CASE|tests/integration/awop-04-13-runner-workflow.test.ts|427|残す|IMPACT_REVIEW中の内容測定と読み取り専用実行を確認し、レビュー中の変更を拒否する。失敗すると変更前のレビュー結果が変更後に適用される|tests/integration/awop-04-13-runner-workflow.test.ts:427; src/runtime/task-workflow-host.ts:334; src/runtime/task-workflow-host.ts:374: 確認
- CASE|tests/integration/awop-04-13-runner-workflow.test.ts|459|残す|実Git Commitの前にworkflow SnapshotとWorktree・indexを照合し、再実行時の重複Commitも抑止する。差分が変化した状態を許すと未検証内容がCommitされる|tests/integration/awop-04-13-runner-workflow.test.ts:459; tests/integration/awop-04-13-runner-workflow.test.ts:500; src/finalizer/process-ports.ts:670; requirements/13-decisions.md:184: 確認
- CASE|tests/unit/awop-09-19-c11-finalizer-production-session.test.ts|216|残す|Finalizer結果の送信失敗後、再接続Sessionで同じ結果を通知しCommitを再実行しない。293はpending一覧からの再起動回復で入口が異なる|tests/unit/awop-09-19-c11-finalizer-production-session.test.ts:216; src/execution/runner-task-ingress.ts:988; requirements/09-interface-and-artifacts.md:121: 確認
- CASE|tests/unit/awop-09-19-c11-finalizer-production-session.test.ts|246|残す|Session・復元世代・Project・Task・Execution不一致でGit実行前に拒否する。破綻すると古い実行や別スコープの操作が外部作用を起こす|tests/unit/awop-09-19-c11-finalizer-production-session.test.ts:246; src/execution/runner-task-ingress.ts:988; requirements/13-decisions.md:34: 確認
- CASE|tests/unit/awop-09-19-c11-finalizer-production-session.test.ts|293|残す|送信失敗後にingressを再作成しpending結果を回復する。Git再実行や未通知の取り残しが起こるとCommit重複または結果消失につながる|tests/unit/awop-09-19-c11-finalizer-production-session.test.ts:293; tests/unit/awop-09-19-c11-finalizer-production-session.test.ts:328; src/execution/runner-task-ingress.ts:988: 確認
- CASE|tests/unit/awop-09-19-c11-finalizer-production-session.test.ts|335|残す|Finalizer依存が設定されていない直接起動でコマンドを拒否する。依存不足を成功扱いすると処理されていない操作が受理されたように見える|tests/unit/awop-09-19-c11-finalizer-production-session.test.ts:335; src/execution/runner-task-ingress.ts:988: 確認
- CASE|tests/unit/awop-09-19-c11-finalizer-production-session.test.ts|363|残す|設置済みHTTP境界でFinalizer claimとdeliveryをSessionに結び付ける。誤ると別Sessionの結果として受理される、または通信が成立しない|tests/unit/awop-09-19-c11-finalizer-production-session.test.ts:363; src/cancel/remote-cancel-http.ts:516; src/cancel/remote-cancel-http.ts:564: 確認
- CASE|tests/unit/task-worktree-input-outcomes.test.ts|10|残す|不正なパス、symlink、WorktreeとRepositoryの境界重複を拒否する。破綻すると指定外へのWorktree作成や既存Repositoryへの干渉が起こり得る|tests/unit/task-worktree-input-outcomes.test.ts:10; src/repository/task-worktree-lifecycle.ts:197; src/repository/task-worktree-lifecycle.ts:239: 確認
- CASE|tests/unit/task-worktree-input-outcomes.test.ts|38|残す|不正なCheckpointを観測入力として受けた場合、Git呼び出し前に失敗する。誤った記録のパスや状態を使って復旧判断することを防ぐ|tests/unit/task-worktree-input-outcomes.test.ts:38; src/repository/task-worktree-git.ts:205: 確認
- CASE|tests/unit/task-worktree-input-outcomes.test.ts|54|残す|Worktree rootの祖先に既存の.gitがある場合に拒否する。見逃すと別Repository内に作業領域を配置し既存状態に干渉し得る|tests/unit/task-worktree-input-outcomes.test.ts:54; src/repository/task-worktree-path.ts:169; src/repository/task-worktree-lifecycle.ts:241: 確認
- CASE|tests/unit/task-worktree-input-outcomes.test.ts|66|未判定|例外を投げるProxy・getterに対する内部入力の取り扱いを検証するが、通常の製品入力でこれらのJavaScriptオブジェクトが境界へ到達する根拠、および具体的な代替テストの照合が不足している|tests/unit/task-worktree-input-outcomes.test.ts:66; src/repository/task-worktree-path.ts:202; src/repository/task-worktree-path.ts:302: 到達可能性と代替の追加調査が必要
- CASE|tests/unit/task-worktree-input-outcomes.test.ts|82|残す|Git出力のパス・object ID・listingが不正、または期待Worktreeと不一致の場合に失敗する。誤解析すると別Worktreeや不正な基準を再利用し得る|tests/unit/task-worktree-input-outcomes.test.ts:82; src/repository/task-worktree-git.ts:328; src/repository/task-worktree-git.ts:405; src/repository/task-worktree-lifecycle.ts:317: 確認
- CASE|tests/unit/task-worktree-input-outcomes.test.ts|134|残す|観測したHEADのobject IDが不正な場合、後続のbranch観測前に失敗する。破綻すると不正なGit状態をCheckpoint照合に利用し得る。82は個別parserの検証で観測順序を通さない|tests/unit/task-worktree-input-outcomes.test.ts:134; src/repository/task-worktree-git.ts:205; src/repository/task-worktree-git.ts:220: 確認

## Findings

- 報告（未検証）: 観測: HEADは指定された8b19f239580201c5b686fb65d7850c9439cbde6fと一致し、作業ツリーに変更はなかった。
- 報告（未検証）: 観測: Git通知の照合テストは主に偽のobserver・reporterを使う。実Gitの外部作用そのものの検証と、通知再送・永続化境界の検証は別である。
- 報告（未検証）: 観測: integrationテストは実WorktreeやローカルGitを使うが、今回の制約に従い実行していない。結果は静的照合であり、実行成功を意味しない。
- 報告（未検証）: 提案: 未判定の66行は、実際の呼び出し元からProxyやgetterが到達できるかを確認し、到達不能なら削除候補として再評価する。

## Follow-up

- tests/unit/task-worktree-input-outcomes.test.ts:66について、製品入口からの入力到達可能性と、該当する異常境界を検証する近接テストを追加調査する。
