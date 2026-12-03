# parity-repository-identity-visible-effects 実行Summary

- Task: parity-repository-identity-visible-effects
- Worker: slot-1
- Attempt: 3d174263-7c27-4a74-ad38-0064fbe1eba6
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-30T15:31:53.459Z

## 実行結果

指定範囲の現物を静的に比較し、互換識別子の問題とは別に、登録済みRepositoryの通常TaskがRustで拒否される経路を確認した。ファイル変更や外部接続は行っていない。

## 変更Path

- なし

## 検証

- 指定されたRunner・Control Planeのソースと要件を読み取り、検索・経路追跡: 静的調査のみ。製品・試験の実行は行っていない。

## Findings

- 報告（未検証）: 【確認事実・通常Task】RustのRepository setupはInitialBindingの保存とsetup consentの記録を行うが、RemoteBindingを作成しない（runner: crates/awop-runner/src/identity/repository_setup.rs:372、crates/awop-runner/src/runtime/app.rs:286）。一方、通常Taskのworktree準備はRemoteBindingのresolveを必須とする（runner: crates/awop-runner/src/repository/worktree.rs:321）。Rustの本番ソース内でRepositoryBindingStore.publishの呼び出しは確認できず、検索で見つかった呼び出しはテスト内だった。したがって、新規setupだけを完了した通常の登録済みRepositoryでは、対応するRemoteBindingが存在せずBindingMismatchになる。旧実装はTask ingressにworktree由来のbinding producerを組み込み、Task処理時にpublishする（runner: src/runtime/remote-cancel-production-host.ts:1665、src/execution/runner-task-ingress.ts:673）。これは識別子形式に依存しない拒否事例である。
- 報告（未検証）: 【確認事実・初期解析】旧・RustともanalysisBindingIdを相関キーとして検証し、Repository Runner Binding ID、Project、Repository、Runnerの一致を用いてローカル登録を一意に取得する（runner: src/cancel/remote-cancel-repository-binding-state.ts:329、crates/awop-runner/src/identity/repository_binding.rs:293）。Rustはさらに取得後にローカルroot、origin、base branchを再照合する（runner: crates/awop-runner/src/analysis/binding.rs:44）。本調査では、この取得経路について互換識別子以外の通常入力の拒否を確定していない。
- 報告（未検証）: 【確認事実・remote照合】旧・Rustともoriginを全件取得して1件を要求し、URLまたはSCP形式を正規化して登録済みremoteと比較し、ローカルbase branchの存在を確認する（runner: src/repository/repository-identity.ts:243、crates/awop-runner/src/repository/identity.rs:64、:191）。この確認は代表的な実行経路の比較であり、全URL入力の同値性を証明するものではない。
- 報告（未検証）: 【確認事実・clone URL】旧Control Planeの正規化はパス要素が単独の「.」「..」である場合を拒否するが、要素内の連続ドットは拒否しない（control-plane: src/control-server/persistence/repository-ownership/repository-ownership-input.ts:131）。Rustの登録入口は正規化後の名前に「..」が含まれるだけで拒否する（control-plane: crates/awop-control-plane/src/browser_repository_register.rs:61、crates/awop-control-plane/src/browser_project_settings.rs:29）。例えばowner/repo..nameという名前がGitHub側でアクセス可能なら、旧側の形式検証を通る入力がRust登録入口で拒否される。ただし当該Repositoryの実在・アクセス可能性は外部接続を行っていないため未確認。
- 報告（未検証）: 【確認事実・許可取消し】旧・Rustとも対象bindingが存在し、Runner Ownerと現在の状態を確認した上で、期待versionに基づきALLOWEDからREVOKEDへ更新する（control-plane: src/control-server/persistence/repository-runner-binding.ts:788、crates/awop-control-plane/src/browser_runner_bindings.rs:280）。ローカル登録のunregisterも両者ともidentityを照合し、consentを先に削除する（runner: src/cancel/remote-cancel-repository-binding-state.ts:367、crates/awop-runner/src/identity/repository_binding.rs:403）。この比較から取消し自体の通常入力の拒否差は確定していない。
- 報告（未検証）: 【提案】通常Taskの修正では、信頼済みのローカル登録と現在の実行権限からRemoteBindingを供給する経路を検討し、初回setup直後に通常Taskを開始するケースを検証する。clone URLの連続ドットについては、GitHubで有効なRepository名との整合を確認した上で登録条件を比較する。

## Follow-up

- なし
