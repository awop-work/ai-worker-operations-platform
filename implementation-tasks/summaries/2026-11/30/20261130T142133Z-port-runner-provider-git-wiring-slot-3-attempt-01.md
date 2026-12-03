# port-runner-provider-git-wiring 実行Summary

- Task: port-runner-provider-git-wiring
- Worker: slot-3
- Attempt: 04413026-6ad7-4509-9e64-ba6cc923673f
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-30T14:21:33.214Z

## 実行結果

指定された読み取り範囲では、旧84ab9b8の通常配布に対象factoryの構築・注入は見つからない。Rust f25d5bcの通常起動にも、同等のプロバイダ取消し監視と未通知Git操作の結果観測・送信の配線は見つからない。

## 変更Path

- なし

## 検証

- git grep / git show / git ls-tree at 84ab9b8 and f25d5bc within the declared scope: factory名、定義元へのimport、reexport、注入先、Rustの通常起動・復旧経路と既存試験を静的に照合。テストは実行していない。Gitは一時キャッシュ作成の権限警告を出したが、読み取り結果は取得できた。

## Findings

- 報告（未検証）: 【旧版の構築箇所】createRunnerProviderPermissionGateはsrc/security/provider-permission.ts:418で定義され、構築呼び出しはtests/unit/awop-05-08-runner-boundary-composition.test.ts:263、:294、:315の3箇所のみ。別名import・reexport経由を含め、宣言された実行時範囲に構築箇所はない。src/execution/task-execution-gate-preparation.ts:135-169は外部から渡されたgate、monitor、statePortを受け取る。通常配布からの注入は確認できない。
- 報告（未検証）: 【旧版のGit factory】createGitOperationReconcilerはsrc/repository/git-operation-reconcile.ts:51で定義され、実行時の外部構築箇所は宣言範囲内にない。試験の構築はtests/integration/awop-09-02-git-notification-reconcile.test.ts:147、tests/unit/awop-09-02-git-notification-reconcile.test.ts:123、:167、:196、:211、:232、:242、:253、:298、:320。integration試験は:185でreconnectへ注入する。実行時のsrc/recovery/reconnect-reconcile.ts:652-662、:1198-1205は任意の注入を受け、未設定かつ対象操作ありの場合は依存不在で待機する。通常配布からの注入は確認できない。
- 報告（未検証）: 【再exportされた送信factory】createGitOperationTransportReporterはsrc/repository/git-operation-reconcile.ts:24で再exportされ、同ファイル:75でreconcilerへtransportとreportScopeが渡された場合に内部構築される。直接構築はtests/unit/awop-09-02-git-notification-reconcile.test.ts:267、:351のみ。通常配布からreconciler自体を構築する経路は見つからず、この内部構築も通常配布では到達しない。対象定義元へのimportとreexportを追跡した範囲で、別名経由の追加構築はない。
- 報告（未検証）: 【取消し監視の比較】旧src/execution/task-execution.ts:294-307は注入されたmonitorで取消しを待ち、src/execution/task-execution-provider-permission-revocation.ts:130-155、:162-185で現在の権限と開始時snapshotを比較し、:190-217で停止後の状態遷移をstatePortへ委ねる。ただし旧通常配布でこれらの依存注入は確認できない。Rustではcrates/awop-runner/src/runtime/installed_vm_task.rs:178-184が当該repository commandのproviderPermissionEnvelopeを拒否し、宣言範囲のRust実装に同等のsnapshot監視・取消し遷移の配線は見つからない。
- 報告（未検証）: 【Git復旧の比較】旧reconcilerは未通知操作をobserverで観測し、reporterを通じて送信できるが、通常配布での注入は確認できない。Rustのcrates/awop-runner/src/runtime/recovery_session.rs:37-48とrecovery/local.rs:175-210はworktree状態を観測し、local.rs:213-243は未確定の外部操作を復旧待ちにする。recovery/reconnect.rs:16-27も未通知GIT_EXTERNALをidle扱いしない。runtime.rs:299-339は復旧中の受信を閉じる。これらは安全な待機・状態照合であり、個々の未通知Git操作の結果を観測して送信する旧reconciler相当の通常起動配線は見つからない。Finalizer等の個別通知処理の存在は、この一般的なGit操作復旧の配線を意味しない。

## Follow-up

- なし
