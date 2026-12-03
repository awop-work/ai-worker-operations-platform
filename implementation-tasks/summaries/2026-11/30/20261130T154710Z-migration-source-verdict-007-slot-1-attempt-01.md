# migration-source-verdict-007 実行Summary

- Task: migration-source-verdict-007
- Worker: slot-1
- Attempt: df37ee8a-4b61-4bbf-9afa-961875382655
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T15:47:10.642Z

## 実行結果

固定版 84ab9b8 と f25d5bc のソースを比較し、15ファイルすべてについて対応候補と未確認分岐を記録した。Post-Revert確認の生成経路と旧単一ファイルBindingの読込経路には欠落を確認した。その他は失敗時の副作用や通常起動への接続を含む完全な照合が未了のため、判定を保留した。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree at 84ab9b8 and f25d5bc: 固定版ソースを読み取り専用で調査。テスト・実装は実行していない。

## Findings

- 報告（未検証）: 1 | 一部欠落 | 旧:src/cancel/post-revert-confirmation-producer.ts:60 | 配布:crates/awop-runner/src/cancel/outbox.rs:63、crates/awop-runner/src/runtime/revert_delivery.rs:119、crates/awop-runner/src/runtime/operations.rs:125 | 旧producerは検証結果のoperationId一致を確認してoutboxへ追加する。配布版は既存outboxの送信を通常経路で行うが、enqueueの呼出しは調査したRustソースではテスト内に限られ、実行結果から検証済み確認を生成・保存する通常経路を確認できない。旧側もproducerは注入可能であり、通常起動での生成接続は別途確認が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/cancel/remote-cancel-finalizer.ts:362 | 配布:crates/awop-runner/src/cancel/remote_git.rs:358、crates/awop-runner/src/runtime/installed_remote_cancel.rs:252、crates/awop-runner/src/runtime.rs:1168 | 旧版はPR close、remote branch delete、revert requestの観測・変更とJournal再送を扱う。配布版の通常laneも3 actionをdispatchし、handoffと結果送信を通る。変更通知喪失後の再観測、revert統合確認、結果再送の全分岐を旧版と照合する証拠が不足。なお別のremote_finalizer.rs:134はclose/deleteのみを扱い、そのfinalize呼出しは調査範囲でテスト内だけである。
- 報告（未検証）: 3 | 保留 | 旧:src/cancel/remote-cancel-http.ts:175 | 配布:crates/awop-runner/src/transport/remote_cancel.rs、crates/awop-runner/src/runtime/installed_remote_cancel.rs:294 | 旧HTTP clientは登録・再認証・session・claim・結果・post-revert送信などを担い、配布版にもremote cancel結果送信の通常呼出しがある。各endpointの認証失敗、timeout、拒否と再送時の副作用、および登録・availability経路の対応を個別に確認する必要がある。
- 報告（未検証）: 4 | 保留 | 旧:src/cancel/remote-cancel-repository-binding-state.ts:260、src/cancel/remote-cancel-repository-binding-state.ts:485 | 配布:crates/awop-runner/src/identity/repository_binding.rs:223、crates/awop-runner/src/runtime/installed_remote_cancel.rs:367 | 旧版はinitial analysis bindingの登録・解決とremote cancel bindingの不変な公開・解決をファイルに保存する。配布版にもpublish、resolve_remote、register、resolve_initialと通常laneのstore接続があるが、重複・不正ファイル・immutable変更時の副作用と旧保存形式の互換性の全分岐は未照合。
- 報告（未検証）: 5 | 一部欠落 | 旧:src/cancel/remote-cancel-runtime-state.ts:99、src/cancel/remote-cancel-runtime-state.ts:191 | 配布:crates/awop-runner/src/identity/repository_binding.rs:175、crates/awop-runner/src/cancel/outbox.rs:186、探索範囲:crates/awop-runner/src | 旧resolverはrepository-bindings.json内の完全一致一件を読む。配布通常laneはrepository-bindingsディレクトリのstoreを開き、旧単一JSONを読む参照はRustソース内に見つからなかった。確認outboxは配布版に存在し、旧pending・terminal形式の再読込を扱うテストもあるが、全quarantine・競合分岐の等価性は未照合。
- 報告（未検証）: 6 | 保留 | 旧:src/execution/runner-finalizer-ingress.ts:84、src/execution/runner-finalizer-ingress.ts:142 | 配布:crates/awop-runner/src/runtime/installed_finalizer.rs:223、crates/awop-runner/src/runtime.rs:1148 | 旧版はsession・availabilityを検査し、finalizerをdispatchして結果を送信しpendingを再送する。配布版の通常laneはclaimと結果送信を行う。旧版のtransport.sendResult/sendMessageへのfallback、重複応答、session切替中のpending結果の各挙動に対応する証拠が不足。
- 報告（未検証）: 7 | 保留 | 旧:src/finalizer/git-finalizer.ts:421、src/finalizer/git-finalizer.ts:489 | 配布:crates/awop-runner/src/finalizer.rs:129、crates/awop-runner/src/runtime/installed_finalizer/claimed.rs:136 | 旧版はworktree bindingとsnapshotを検査し、commit・push・draft PRをJournal付きで扱う。配布版もexecute、結果保存・配送および通常claim経路を持つ。未知の外部操作、保存失敗、既存PRやcontent digestの細かな各分岐を確認してから全体の等価性を判定する必要がある。
- 報告（未検証）: 8 | 保留 | 旧:src/finalizer/process-ports.ts:406、src/finalizer/process-ports.ts:660 | 配布:crates/awop-runner/src/repository/system_worktree/finalizer.rs:149、crates/awop-runner/src/repository/system_worktree/finalizer/remote.rs:1、crates/awop-runner/src/runtime/installed_finalizer/claimed.rs:23 | 旧版はGit状態・content digest・commit・push・PR用プロセスを実装する。配布版にもlocalおよびremote effect adapterが通常claimed finalizerから使われる。index、rename、失敗分類、timeoutと中断後の副作用を照合する証拠が不足。
- 報告（未検証）: 9 | 保留 | 旧:src/finalizer/task-worktree-binding.ts:31 | 配布:crates/awop-runner/src/runtime/worktree_host.rs:116、crates/awop-runner/src/runtime/installed_vm_task.rs:397、crates/awop-runner/src/runtime/installed_finalizer.rs:171 | 旧resolverはACTIVE worktree、repository bindingとexecution boundaryを照合し、操作中にcapabilityを再検証する。配布版もsessionに所有されたworktreeを解決するが、base commit、remote変更、境界失効後の再検証とworkflow content観測の完全な対応は未確認。
- 報告（未検証）: 10 | 保留 | 旧:src/recovery/reconnect-reconcile-cleanup.ts:30、src/recovery/reconnect-reconcile-cleanup.ts:74 | 配布:crates/awop-runner/src/recovery/cancel_cleanup.rs:77、crates/awop-runner/src/recovery/installed_cleanup.rs:206 | 旧ファイルはcleanup状態の要約、停止観測、Git operation reconciliation結果の検証を担当する。配布版には通常のinstalled cleanupと4回の停止・discard処理があるが、検証対象フィールドと不正なreconcile結果を拒否する各条件の対応は未確認。
- 報告（未検証）: 11 | 保留 | 旧:src/recovery/reconnect-reconcile-contract.ts:26、src/recovery/reconnect-reconcile-contract.ts:253 | 配布:crates/awop-runner/src/recovery/cancel_cleanup.rs:3、crates/awop-runner/src/recovery/reconnect.rs:32 | 旧版は4回・5秒のcleanup定数、waiting理由、port、結果およびidentityの契約を定義し、配布版にも同じcleanup定数とwaiting型がある。全waiting理由、結果フィールド、手動retry・availability境界の対応を判定するには利用側を含めた照合が必要。
- 報告（未検証）: 12 | 保留 | 旧:src/recovery/reconnect-reconcile-evidence.ts:87、src/recovery/reconnect-reconcile-evidence.ts:185、src/recovery/reconnect-reconcile-evidence.ts:212 | 配布:crates/awop-runner/src/recovery/local.rs:43、crates/awop-runner/src/recovery/local.rs:175、crates/awop-runner/src/runtime/recovery_session.rs:80 | 旧版はwaiting時の復旧手順、Git状態、再開権限、worktree証拠を検証する。配布通常経路もcheckpoint・binding・Gitと再開権限を検証するが、旧waiting結果に含まれる復旧手順と各フィールドの拒否条件は未照合。
- 報告（未検証）: 13 | 保留 | 旧:src/recovery/reconnect-reconcile-input.ts:62、src/recovery/reconnect-reconcile-input.ts:240 | 配布:crates/awop-runner/src/recovery/local.rs:43、crates/awop-runner/src/recovery/reconnect.rs:150 | 旧版はrequestの許可フィールド、識別子、sessionおよび注入portを検証する。配布版は型付きrequestとcheckpointのidentity検査を持つが、通常経路が受け取る外部入力と旧requestの未知フィールド・不正値の拒否動作を比較する必要がある。reconnect.rsのreconcile自体は調査した呼出しではテスト内だけである。
- 報告（未検証）: 14 | 保留 | 旧:src/recovery/reconnect-reconcile-journal.ts:108、src/recovery/reconnect-reconcile-journal.ts:208 | 配布:crates/awop-runner/src/recovery/local.rs:87、crates/awop-runner/src/recovery/reconnect.rs:18、crates/awop-runner/src/runtime/execution.rs:119 | 旧版はcheckpointとJournalから再実行候補・未確認外部操作を抽出し、recordとidentityを検証する。配布版は通常経路でJournalのidentity・workflowを照合し、空checkpoint時は未通知外部操作を含めidleを確認する。候補の重複排除、各statusと外部操作の再照合の完全な対応は未確認。
- 報告（未検証）: 15 | 保留 | 旧:src/recovery/reconnect-reconcile.ts:250、src/recovery/reconnect-reconcile.ts:729、src/recovery/reconnect-reconcile.ts:966 | 配布:crates/awop-runner/src/recovery/local.rs:43、crates/awop-runner/src/runtime/recovery_session.rs:60、crates/awop-runner/src/recovery/installed_cleanup.rs:206 | 旧版は再接続時にreceipt・finalizerをfenceし、checkpoint、旧process、Git、Journal、外部操作、新executionを照合し、cancel cleanup失敗時はPAUSEDのまま手動retryを許す。配布通常経路は複数のRecovery・session・cleanup処理に分かれる。Rustのreconnect::reconcileはテスト呼出しのみであり、通常経路での全fence解放条件、再開と古い結果拒否を通して確認する必要がある。

## Follow-up

- 保留項目について、各旧分岐と配布通常起動からの実行経路を続けて照合し、特に通知喪失後の副作用、旧データの読込、session変更時のfenceを確認する。
