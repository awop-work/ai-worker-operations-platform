# review-finalizer-worktree-resolve-dec02 実行Summary

- Task: review-finalizer-worktree-resolve-dec02
- Worker: slot-1
- Attempt: 477c9ace-4fa2-4a06-bcb2-5eb8bcd6e122
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-02T10:00:39.576Z

## 実行結果

旧Finalizerのresolve、assertValid、workflowContent.observeに対応するRust側の入口と利用箇所を静的に特定した。対応処理は単一のresolverではなく、所有Worktreeの取得、LocalGitの検証、snapshotの内容ダイジェスト計算に分かれている。呼び出し経路と照合項目は確認できたが、全入力・競合条件での動作同等性は静的調査だけでは確定できない。

## 変更Path

- なし

## 検証

- 読み取り専用のソース照合: binding：旧版はsrc/runtime/remote-cancel-production-host.ts:1368のcreateInstalledRunnerFinalizerからsrc/finalizer/task-worktree-binding.ts:43のresolveを使用する。ACTIVE record、execution boundary、repository bindingを取得し、task・repositoryの一致を確認してtaskId、projectId、repositoryId、branch、baseBranch、worktreePath、remoteNameと能力を返す。利用側src/finalizer/git-finalizer.ts:421,678,1091は値とcommandのscopeを照合し、branchも確認する。Rustの製品入口はcrates/awop-runner/src/runtime/installed_finalizer.rs:159のrun_claimからhost.finalizer_ownerを取得し、同:175で再取得する。manual入口もinstalled_finalizer/manual.rs:73-90で同様に取得・再確認する。実装はinstalled_vm_task.rs:147,397およびworktree_host.rs:116にあり、active owner、commandのproject・repository・branch、session・generation、binding、rootを確認する。OwnedWorktreeのfinalizer_bindingはrepository/worktree.rs:165にあり、pathとbase commitはownerに保持される。旧版の返却オブジェクトとRustの構造は異なるが、これらの項目の取得先と利用経路は静的に確認できる。
- 読み取り専用のソース照合: assertValid：旧版src/finalizer/task-worktree-binding.ts:61は現在のACTIVE record、worktree ID、branch、project、repository、base commit、bindingのrepositoryとremote名、保存したexecution boundaryを再検証する。resolve時と内容観測の前後で呼ばれ、git-finalizer.ts:692,709でも観測直前に呼ばれる。Rustはrepository/worktree.rs:201のOwnedWorktree.checkで終了状態、repository・root・worktreeのファイルシステム識別を確認する。repository/system_worktree/finalizer.rs:58,112のLocalGitはさらに認可・取消、Git link、metadata識別、進行中のGit操作状態を検査し、同:149のrunはGit子プロセスの前と正常終了後にvalidateする。GitEffectsはfinalizer/remote.rs:51,102,167でbindingとcontextを検査し、finalizer.rs:217,224,284で利用する。所有権再取得とLocalGit検証を合わせた対応であり、検査内容・時点が完全に同一という意味ではない。
- 読み取り専用のソース照合: workflowContent.observe：旧版task-worktree-binding.ts:97は固定base commitを渡してobserveTaskWorkflowContentを呼び、前後にassertValidする。src/finalizer/process-ports.ts:539,561ではHEAD・branch・statusを取得し、内容観測後に再取得して変化を確認する。Rustはinstalled_finalizer/claimed.rs:309,337でLocalGitとGitEffectsを組み立て、finalizer.rs:272のsnapshotを呼ぶ。system_worktree/finalizer.rs:235,260,287はindexのコピーと作業内容からtreeを作り、固定base treeとの差と検証済みblobからfinalizer/content.rs:105,123のmanifest digestを計算する。HEADと元indexを再確認し、Git実行の前後にvalidateする。Commitではfinalizer.rs:277-295で変更あり・digest一致を確認し、実行後もsnapshotを照合する。旧内容観測本体は指定read_scope外のため、その内部実装全体との同等性は判定していない。
- 指定の既存調査資料の確認: docs/migrations/rust/2026-11-30-parity/worktree-upgrade.mdの既知事項として、旧版作成の追跡ファイルに未コミット変更があるWorktreeはRust版で再利用・復旧観測を拒否すること、ID省略形式の引き継ぎ差、および大きなGit index出力の取得差が報告されている。資料中のGit観測条件の一致は、Finalizerの全経路・全内容観測条件の同等性を証明するものではない。
- 未実施: 契約に従い、テスト、Git作業、CLI試験、外部接続、環境変更は行っていない。静的照合だけでは、内容観測中にファイルだけが変更されHEADとindexは変わらない競合、symlink・特殊mode、ignore設定、サイズ上限付近の入力、旧版作成Worktreeからの製品Finalizer実行結果の一致は確定できない。これらを判定するには、それぞれ固定版を用いた独立した実測が必要。

## Findings

- なし

## Follow-up

- なし
