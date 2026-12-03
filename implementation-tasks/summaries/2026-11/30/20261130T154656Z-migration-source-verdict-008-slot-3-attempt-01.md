# migration-source-verdict-008 実行Summary

- Task: migration-source-verdict-008
- Worker: slot-3
- Attempt: a1c8f813-603d-445c-b1f9-9a0758b87f4a
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T15:46:56.888Z

## 実行結果

固定版 84ab9b8 と f25d5bc のソースを部分照合した。14ファイルの全責務、失敗時の副作用、配布起動経路の照合は完了していないため、各判定を保留とする。

## 変更Path

- なし

## 検証

- git show 84ab9b8:<対象ファイル> / git grep f25d5bc -- crates/awop-runner/src: 固定版の一部を読み取り、対応候補と一部の呼出元を確認。全分岐の照合は未完了。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/repository/git-operation-reconcile-support.ts:238 | 配布:crates/awop-runner/src/transport/finalizer.rs:139 | 旧版は操作・観測・通知状態を検証する。Rust側にFinalizer journalの検証はあるが、旧操作形式と不正観測の全分岐を照合する必要がある。
- 報告（未検証）: 2 | 保留 | 旧:src/repository/git-operation-reconcile.ts:83 | 配布:crates/awop-runner/src/finalizer/reconcile.rs | 旧版は未通知操作を観測し、観測失敗や未確認時は待機、結果保存後に通知する。Rust側の観測・保存・通知失敗時の状態遷移と呼出元の照合が必要。
- 報告（未検証）: 3 | 保留 | 旧:src/repository/git-operation-report.ts:185 | 配布:crates/awop-runner/src/transport/finalizer.rs:35 | 旧版は現在のsessionとscopeを使いGit operation reportを構成する。Rust側のFinalizer deliveryは確認したが、汎用Git operation reportと旧envelopeの対応、送信失敗時の扱いは未確認。
- 報告（未検証）: 4 | 保留 | 旧:src/repository/manual-integration-verification.ts:1090 | 配布:crates/awop-runner/src/finalizer/content.rs:114、crates/awop-runner/src/finalizer、crates/awop-runner/src/repository/system_worktree/finalizer | 旧版はremote照合とfetch、祖先関係、対象とremoteのcontent digest、revertを検証し、失敗時は待機結果を返す。Rust側にはcontent identityがあるが、PR解決、fetch、副作用、revert検出の実行経路を確認する必要がある。
- 報告（未検証）: 5 | 保留 | 旧:src/repository/repository-identity.ts:587 | 配布:crates/awop-runner/src/repository/identity.rs:65 | 旧版はremote正規化、選択・binding照合、base branch、repository相対pathを検証する。Rust側のremote正規化と選択検証は候補だが、相対pathと失敗分岐および利用元の照合が必要。
- 報告（未検証）: 6 | 保留 | 旧:src/repository/task-worktree-git.ts:205 | 配布:crates/awop-runner/src/repository/git.rs:407、crates/awop-runner/src/recovery/local.rs:200 | 旧版はworktreeのGit状態とcontent digestを観測し、listingやbranchも検証する。Rust側に観測と復旧時の呼出しがあるが、digestの対象と不正listingの分岐を照合する必要がある。
- 報告（未検証）: 7 | 保留 | 旧:src/repository/task-worktree-lifecycle-support.ts:196 | 配布:crates/awop-runner/src/repository/worktree.rs:351 | 旧版はbinding fingerprint、task worktree identity、記録・安全なserver payloadを作る。Rust側はprotocolのidentity導出を呼ぶが、旧識別子互換性、terminal状態と公開payloadを照合する必要がある。
- 報告（未検証）: 8 | 保留 | 旧:src/repository/task-worktree-lifecycle.ts:181 | 配布:crates/awop-runner/src/repository/worktree.rs:422、crates/awop-runner/src/runtime/worktree_host.rs:49 | 旧版はworktreeの作成・再利用・terminal管理を行う。Rust側には作成後のlisting確認とruntime hostがあるが、失敗後の残存物、再取得、discard候補の全分岐を照合する必要がある。
- 報告（未検証）: 9 | 保留 | 旧:src/repository/task-worktree-path.ts:112 | 配布:crates/awop-runner/src/repository/path.rs:55、crates/awop-runner/src/repository/worktree.rs:335 | 旧版はsymlink、root境界、Git repository祖先、filesystem identityを検証する。Rust側に対応する検証とworktree作成からの呼出しがあるが、macOS aliasと競合時の全分岐の同等性は未確認。
- 報告（未検証）: 10 | 保留 | 旧:src/runtime/cli-task-finalizer-mailbox.ts:59 | 配布:crates/awop-runner/src/runtime/installed_finalizer/manual.rs:80、crates/awop-runner/src/state/cli_task.rs:482 | 旧版は入力digestで未観測receiptを再利用し、処理失敗もreceiptに保存する。Rust側の手動Finalizerと旧receipt保持のテストは確認したが、旧receiptを実際に再取得・処理する経路は未確認。
- 報告（未検証）: 11 | 保留 | 旧:src/runtime/finalizer-production-loop.ts:59 | 配布:crates/awop-runner/src/runtime/installed_finalizer.rs:223 | Rust側にsessionの有効性を確認してFinalizerをclaimする経路がある。旧loopの再試行、送信失敗、停止時の挙動と通常起動からの到達性を照合する必要がある。
- 報告（未検証）: 12 | 保留 | 旧:src/runtime/remote-cancel-loop.ts:106 | 配布:crates/awop-runner/src/runtime/installed_remote_cancel.rs:331 | Rust側に現sessionでremote cancelをclaimする経路がある。旧loopの再接続、結果送信失敗、停止・cleanupの分岐と通常起動からの到達性を照合する必要がある。
- 報告（未検証）: 13 | 保留 | 旧:src/runtime/remote-cancel-production-host.ts:1800 | 配布:crates/awop-runner/src/runtime/installed_remote_cancel.rs:365、crates/awop-runner/src/runtime/worktree_host.rs:49 | 旧hostはinstalled serviceの構成、binding、credential gate、taskと各loopを組み立てる。Rust側には分割されたhostとjournalがあるが、全依存の接続、起動失敗時の解放および通常起動経路の確認が必要。
- 報告（未検証）: 14 | 保留 | 旧:src/transport/finalizer-transport.ts:61 | 配布:crates/awop-runner/src/transport/finalizer.rs:24、crates/awop-runner/src/runtime/installed_finalizer.rs:137 | 旧版はcommand digestとscopeを検証し、結果送信後に通知済みを記録する。Rust側にはclaim・deliveryの検証と送信経路があるが、旧envelopeのidentity検証および送信成功後の記録失敗時の扱いを照合する必要がある。

## Follow-up

- 各保留分岐について、固定版の実装と通常起動からの呼出連鎖を追跡し、旧データの読取・復旧経路と失敗時の副作用を確認する。
