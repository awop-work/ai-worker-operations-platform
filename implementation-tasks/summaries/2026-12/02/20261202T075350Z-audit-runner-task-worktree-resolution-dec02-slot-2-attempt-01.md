# audit-runner-task-worktree-resolution-dec02 実行Summary

- Task: audit-runner-task-worktree-resolution-dec02
- Worker: slot-2
- Attempt: c8f45f8c-cb18-4058-bc41-46e922e83b02
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T07:53:50.569Z

## 実行結果

固定版の呼出経路と既存照合を確認した。通常起動ではRust側のタスク受領と新規Finalizer処理に実行ホストが接続されないため、内部関数の対応を通常起動での同等性とは判定できない。識別とWorktree再検証には対応箇所があるが、条件別の直接比較は一部残る。

## 変更Path

- なし

## 検証

- 固定コミット84ab9b8・f25d5bcのソース、既存試験、parity資料を読取: 実施。依頼どおり試験の再実行、ビルド、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 通常起動の差: 旧版はsrc/runtime/main.tsからsrc/execution/runner-task-ingress.ts、およびsrc/runtime/remote-cancel-production-host.tsからFinalizer resolverに到達する。既存資料docs/migrations/rust/2026-11-30-parity/findings.mdは、Rust f25d5bcの通常起動では実行ホストが渡されず、タスク受領と新規Finalizer処理が開始できないと記録している。内部処理の比較と通常起動の到達性は分けて評価する必要がある。
- 報告（未検証）: arraysMatchとexecutionIdentity: 旧src/execution/runner-task-ingress-identity.ts:6,16は引数配列を長さ・位置ごとに比較し、実行識別にRunner、session、restore generation、scope、kind、command、args、digestを保存する。呼出元はrunner-task-ingress.ts:578。Rustの対応はcrates/awop-runner/src/execution/ingress.rs:38,225,251,379で、認証済み識別と正規化されたintentに分かれ、argsは順序を保持する配列として格納される。順序変更を含む同一入力の直接比較結果は確認できず、実行識別全体の同等性は未確定。
- 報告（未検証）: operationIdentityとoperationIdentitiesMatch: 旧identity.ts:35,59とrunner-task-ingress.ts:283はoperationIdで既存操作を引き、action、scope、digest、およびEXECUTEのkind・command・順序付きargsを比較する。CANCELにはkind・command・argsを持たせない。Rust ingress.rs:93,104,162,225,442はCANCEL専用の正規化digestとintent、EXECUTEのdigestとintentをJournalで照合する。双方に取消の別扱いがあるが、全フィールドの拒否結果や重複処理の同等性は直接比較されていない。
- 報告（未検証）: executionMatchesと再接続: 旧identity.ts:78とrunner-task-ingress.ts:539は完了済み・実行中の実行を照合し、scope、executionId、kind、command、digest、順序付きargsを比較する。保存したrunnerId・sessionId・restoreGeneration自体はこの関数では比較せず、呼出前に現在のsessionを検査する。Rust ingress.rs:389,442とstate/journal.rs:117,457は操作Journalの照合にexecutionId・sessionId・restoreGenerationを使い、対象呼出ではsessionの照合を省略しない。これは比較位置と条件の差だが、旧側のdurable処理を含む再接続の最終結果が必ず異なるとまでは確定できない。同一世代・新session、異なる世代、同じexecutionIdで別operationIdの場合の照合が必要。
- 報告（未検証）: FinalizerのWorktree取得・再確認: 旧src/finalizer/task-worktree-binding.ts:31はlifecycleのrecord、execution boundary、repository bindingを取得し、ACTIVE、taskId、repositoryIdとboundaryの有効性を確認する。assertValidはrecordとbindingを再取得し、worktreeId、branch、project、repository、baseCommit、remoteNameと元のboundaryを再検証する。Rustの対応はruntime/worktree_host.rs:116、runtime/installed_vm_task.rs:397、runtime/installed_finalizer/manual.rs:80で、active owner、認証主体・世代、scope、branch、bindingなどを確認し、手動処理中はownerを再取得してworktreeIdとbindingIdを照合する。検査項目と配置が異なるため、baseCommit・remote・branch変更やcapability失効の各時点で同じ結果になるかは未確認。
- 報告（未検証）: 内容観測: 旧resolverはworkflowContent.observeの前後でassertValidし、元のbaseCommitでobserveTaskWorkflowContentを呼ぶ。旧tests/integration/awop-04-13-runner-workflow.test.ts:480では内容変更後のCOMMITがSNAPSHOT_MISMATCHになる条件を扱う。Rust workflow/content.rs:372はbase commitの存在とHEADの祖先関係を確認し、二度のscanの一致とisolation再検証を要求する。Finalizer側はfinalizer.rs:281で観測digestを命令のdigestと比較するが、これらを旧resolverの観測と同じ通常経路として証明する既存比較は確認できない。
- 報告（未検証）: 既存試験の範囲: 旧tests/finalizer/git-finalizer.test.ts:401,542は失効したWorktree、取得失敗、無効なboundaryなどでGit操作前に安全停止する条件を扱う。parity/source-behavior-index.tsv:695,710は対象2モジュールを部分照合と記録し、runner-workflow-command-handover.mdは30組の一致を命令と結果IDの生成・引渡しに限定している。runner-finalizer-results.mdの900条件はGit結果判定の比較であり、resolverの全取得・再検証条件を証明しない。

## Follow-up

- 必要な残照合: 固定版の既存試験・資料で、argsの並べ替え、CANCELのscope・digest変更、同一operationの新session再送、同一executionの別operationを条件別に追跡する。
- Worktreeの取得直後・観測前後・Git副作用前に、ACTIVE失効、worktreeId・branch・baseCommit・repository binding・remoteの変更と内容変更を起こした場合を、旧resolverとRustの対応経路で比較する。既存資料だけで判定できない条件は未検証として残す。
