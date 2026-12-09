# g1-runner-normal-receipt-availability-review 実行Summary

- Task: g1-runner-normal-receipt-availability-review
- Worker: slot-1
- Attempt: 1880f6b5-d118-4993-86fd-add417822dfc
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-06T04:41:20.840Z

## 実行結果

Rustの通常起動では、TaskHostがないため受付状態の同期自体が起動せず、PAUSEDが継続する構造を確認した。旧TypeScriptはTaskHostや試験用VMの指定がなくても通常サービスを構成し、安全な再接続確認後に受付状態を同期する。ただし、AVAILABLEが会話とTask受領の両方に使われるため、TaskHostなしでAVAILABLEを報告する修正の安全性は、指定された読取範囲だけでは確定できない。

## 変更Path

- なし

## 検証

- 指定された読取範囲のソースと要件を静的に照合: 実施。外部通信、実機操作、テスト実行、ファイル変更は行っていない。ステージングの状態は依頼に記載された前提として扱い、独立には検証していない。

## Findings

- 報告（未検証）: 【旧TypeScriptの受付同期】通常サービスは未指定のTaskHostを空のoverrideとして扱い、試験用VM境界が未指定なら既存の境界設定をそのまま使う（awop-runner/src/runtime/remote-cancel-production-host.ts:779、:795、awop-runner/src/runtime/installed-vm-task-boundary.ts:285）。接続後に再接続reconcileがIDLEまたはRESUMEDとなり、ingressの安全条件が成立したうえで、現在のSession・世代、Credential、同意済みローカルBindingとGit identityを確認する。各BindingのCOMPLETE_SETUPとRECONCILEの応答がAVAILABLE／ENABLED／READYなら、そのSessionを受付可能として記録する（awop-runner/src/runtime/main.ts:719、awop-runner/src/runtime/remote-cancel-production-host.ts:1647、:1915、:1973、awop-runner/src/runtime/runner-availability-sync.ts:104）。したがって、VM未指定だけで同期を省略する構造ではない。
- 報告（未検証）: 【旧版の受領と実行】受付可能への遷移はTaskの自動受領を意味しない。明示Assignee、本人の明示操作、Membership・権限・依存・競合・Binding・空き枠などを確認する必要がある（ai-worker-operations-platform/requirements/06-task-assignment.md:27、:39、:41）。試験用VM未指定時に実行境界が自動で生成される証拠はなく、実行側は受付停止やWorktree境界不備を拒否する（awop-runner/src/runtime/installed-vm-task-boundary.ts:293、awop-runner/src/execution/runner-task-ingress.ts:278、:640）。実行制限を適用できない場合はImplementation TaskとRepository由来Commandの受領をdisabledにする要件がある（ai-worker-operations-platform/requirements/05-local-runner.md:165）。
- 報告（未検証）: 【Rustの原因】installed_vm_task::prepareは境界がNoneなら即座にNoneを返す。通常起動でTaskHostがない場合、接続後のSessionLaneと、その中のSessionReceiptが生成されないため、SessionReceipt::reconcileからAvailabilitySync::reconcileに到達しない（awop-runner/crates/awop-runner/src/runtime/installed_vm_task.rs:264、awop-runner/crates/awop-runner/src/runtime.rs:683、:303、:1408）。これは依頼に記載されたPAUSEDの説明と整合するが、実機の他の不成立条件を排除する証拠ではない。
- 報告（未検証）: 【現在の安全条件】RustのSessionReceiptはTaskHostのreceipt_readyと資源制限を安全条件に含め、復旧待ち、未整理のCheckpointやJournalがある場合は受付を閉じる（awop-runner/crates/awop-runner/src/runtime.rs:247、:303、awop-runner/crates/awop-runner/src/runtime/execution.rs:125）。AvailabilitySyncはSession・登録・Credential・Binding・Git identityを再確認し、確認中や変更時は受付を閉じる（awop-runner/crates/awop-runner/src/availability.rs:61、:101、:143）。これらを単にtrueに置き換える修正は根拠がない。
- 報告（未検証）: 【明示受領と会話】Rust CLIの通常受領は復旧情報がないこと、ローカルのreconcileと現在Sessionを確認してから送信する（awop-runner/crates/awop-runner/src/runtime/task_cli.rs:325、:389）。Control Planeの通常の受領枠はAVAILABLEを要求する一方、指定Session付きの復旧経路にはPAUSEDでもENABLED・設定済み・接続中などの別条件がある（awop-control-plane/crates/awop-control-plane/src/runner_task_receipt.rs:254）。会話対象の選択は有効なProject BindingとAVAILABLEを要求し、PAUSEDならRUNNER_PAUSEDを返す。Sessionも現在世代でなければ選択しない（awop-control-plane/crates/awop-control-plane/src/conversation_target.rs:37）。RustのconversationAvailableは会話設定の存在から立ち上がる別の状態であり、CPのAVAILABLEを保証しない（awop-runner/crates/awop-runner/src/runtime.rs:809、:835、:1213）。
- 報告（未検証）: 【修正案と未解決点】最小の移植候補は、Sessionに紐づく受付意思・接続・復旧確認と同期のライフサイクルをTaskHost付きSessionLaneから分離し、通常起動でも同期できるようにすること。ただし、共有AVAILABLEを報告すると会話だけでなくWeb等のTask受領候補にも影響するため、TaskHost不在時に実行できないTaskを確実にdisabledにする既存経路と、その受付時点の保証を確認することが前提となる。指定範囲ではその保証を最後まで確認できず、TaskHost要件を外してAVAILABLEにする具体的な実装を安全な修正として断定できない。
- 報告（未検証）: 【提案する検証】実装前に通常起動での明示受領から実行境界までの全経路と、会話のみ利用可能な場合のCP側受領判定を確認する。その後、試験用VMなしの通常Sessionでの同期、会話受付、実行境界なしTaskの拒否を対象テストで検証する。併せて手動一時停止、BindingやGit identityの変更、Credential・Session・世代変更、復旧やCancel cleanup未完了時に受付が閉じることを確認する。

## Follow-up

- 通常起動におけるTask受領可否と実行境界の全経路を確認できるよう、関連するRunner ingress・境界設定およびControl PlaneのWeb受領判定の読取範囲を提示してください。
