# review-runner-live-consent-parity-dec02 実行Summary

- Task: review-runner-live-consent-parity-dec02
- Worker: slot-1
- Attempt: d9e2c839-cad4-4fb8-b7ad-4b3723227a81
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-02T11:50:04.848Z

## 実行結果

固定版の通常起動構成では、旧版のプロバイダー権限失効用の依存注入を確認できず、配布Rust版でも通常AIタスクの実行中失効を比較できる経路は確認できなかった。両版の同一条件での実測は残る。

## 変更Path

- なし

## 検証

- 固定Gitオブジェクト 84ab9b8 と f25d5bc の指定範囲を git show / git grep で照合: 読み取りによる確認を実施。テストの実行や外部接続は行っていない。

## Findings

- 報告（未検証）: 【旧版の組み立て】84ab9b8 の src/runtime/remote-cancel-production-host.ts:779,795-817 は taskHost.boundaryOptions を基に境界とキューを組み立てる。src/runtime/installed-vm-task-boundary.ts:293-298 は通常構成で base をそのまま返し、src/runtime/main.ts:596-599,705-719 と src/execution/runner-task-ingress.ts:1078-1080 を経て実行境界に渡す。指定された runtime・execution・provider-permission の範囲では、通常サービスが providerPermissionGate、providerPermissionRevocationMonitor、providerPermissionStatePort を生成・注入する呼出元は確認できなかった。外部から boundaryOptions を与える構成は存在する。
- 報告（未検証）: 【旧版が止まる条件】84ab9b8 の src/execution/task-execution-gate-preparation.ts:131-140,163-175 は AI_CLI の権限準備に失敗すると execution-authorization-denied を返す。envelope があれば gate が必要で、続く失効準備では envelope、gate、readCurrent と waitForRevocation を持つ monitor、状態更新メソッドを持つ port が必要。envelope がなくても後者の準備で拒否される。OS境界や停止能力が欠ける場合はそれ以前にも停止する。
- 報告（未検証）: 【旧版の条件付き処理】依存が揃う場合、84ab9b8 の src/execution/task-execution.ts:294-324,369-382,500-565,700-708 は開始前に現在権限を確認し、実行中は失効通知を完了・停止要求と競合させる。安全停止が確認された後に限り状態更新を呼び、停止または更新を確認できなければ RELEASE_BLOCKER とする。src/execution/task-execution-provider-permission-revocation.ts:130-159,190-219 は開始時 snapshot と現在値の照合、および execution INVALIDATED、lease RELEASED、claim／reservation RETAINED、WAITING、自動再開なしの原子的更新を要求し、COMMITTED の応答だけを成功とする。これは注入された port の契約であり、通常サービスで保存が行われた証拠ではない。
- 報告（未検証）: 【旧試験】84ab9b8 の tests/unit/awop-05-08-runner-boundary-composition.test.ts:314-364 は不一致の権限判定で開始前に DISABLED となり、プロセス起動が0回であることを検査する。指定された旧 unit／integration 試験で失効 monitor や状態更新 port の呼出しを検索した範囲では、実行中失効の停止・保存という副作用を検査するケースは確認できなかった。提示された historical-module-paths.md も開始前拒否を実行中失効の証拠とは扱っていない。
- 報告（未検証）: 【配布Rust】f25d5bc の crates/awop-runner/src/runtime.rs:676 は test_vm_boundary から installed VM task host を準備する。runtime/installed_vm_task.rs:178-198,301-307,319-325 の host は REPOSITORY_COMMAND の限定形だけを受け、AI_CLI は scope 解決・worktree の経路に入らない。execution/vm_fixture.rs:208-218 にも AI_CLI を許可しない試験がある。したがって、この経路から通常AIタスク実行中のプロバイダー権限監視や失効専用の状態保存へ到達するとは確認できない。
- 報告（未検証）: 【Rustの一般的な停止・保存】f25d5bc の runtime/execution.rs:333-354,386-419 は session／generation と認可を確認して実行所有者と lease を設定する。execution/ingress.rs:421-459,479-513 は命令の journal 受領、重複抑止、実行結果の保存を行う。runtime/execution.rs:431-474 と execution/stop.rs:313-363 には明示的 cancel や所有プロセス／VMの停止経路があるが、これらをプロバイダー権限失効の監視・WAITINGへの更新と同一視する根拠はない。
- 報告（未検証）: 【独立した会話チャネル】f25d5bc の conversation/host.rs:248-249,311-319,340-358,391-399,483-491 は会話の認可、登録・参照先Repositoryの同意、sessionを準備時と結果保存前後に確認する。runtime/installed_conversation.rs:248-260 の provider_ready は選択されたローカルプロバイダーとの一致を確認する。これらは通常タスクのプロバイダー権限 snapshot の実行中監視や失効時のタスク状態遷移を示すものではない。
- 報告（未検証）: 【残件・提案】両固定版で同一の AI_CLI、開始時権限、実行中の失効時点を用意できる構成を特定したうえで、起動・失効検出・子プロセスとVMの停止確認・結果・execution／lease／claim／reservation／taskの保存状態・再送時の挙動を比較する。現状の通常起動経路では両版ともその条件への到達が確認できず、同等性や実際の保存結果は未確定。

## Follow-up

- なし
