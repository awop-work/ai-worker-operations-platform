# port-runner-revert-legacy 実行Summary

- Task: port-runner-revert-legacy
- Worker: slot-2
- Attempt: 3fe1aad6-2efa-492d-91ce-e6a582093ee3
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-30T13:56:18.342Z

## 実行結果

旧版84ab9b8のJournal書込から通知再送までと、配布版f25d5bcの読込・認可条件を静的に照合した。旧Production構成テストの完全なConfirmation入力は配布版の追加照合条件に一致する。一方、旧Loop単体テストの簡略入力は配布版では送信対象にならない。

## 変更Path

- なし

## 検証

- git cat-file, git ls-tree, git show, git grep（指定Commitの読取）: 84ab9b8とf25d5bcのCommit、対象実装、関連テストを確認。テストは実行していない。

## Findings

- 報告（未検証）: 観測: 84ab9b8のsrc/cancel/remote-cancel-finalizer.ts:197, 544-553, 585-610では、JournalにoperationId・taskId・payloadDigest、executionId=command.handoffId、sessionId=remote-cancel-{assignedRunnerId}、restoreGeneration、GIT_EXTERNAL、REMOTE_CANCELと元commandを保存する。成功Resultはcommandのidentityを継承し、REVERT_INTEGRATED観測を含む。Result送信成功後にNOTIFIEDを記録する。
- 報告（未検証）: 観測: 84ab9b8のsrc/runtime/remote-cancel-loop.ts:115-153, 208-224では、未通知Resultの再送を先に行い、JournalがSUCCEEDED・NOTIFIED・REVERT_INTEGRATEDのoperationに限ってpending Confirmationを送る。src/cancel/post-revert-confirmation-producer.ts:59-78は検証器の出力を保存し、operationIdの一致を要求する。旧outboxはintegrationConfirmationを任意のJSON objectとして保存する（src/cancel/remote-cancel-runtime-state.ts:130-143）。
- 報告（未検証）: 互換ケース: 84ab9b8のtests/integration/awop-07-12-r6-production-entrypoint.test.ts:139-185, 287-370は、実際にFinalizerが作る正常Journalと、taskId・projectId・repositoryIdをcommandに一致させ、evidence.snapshotIdをConfirmationのpost-Revert snapshotIdに一致させた入力を使う。source snapshotとpost-Revert snapshotは異なってよい。このテストは503後、同一generationの新Sessionで再送する。f25d5bcのcrates/awop-runner/src/runtime/revert_delivery.rs:22-63, 71-89, 155-165の静的条件にこの入力は一致する。
- 報告（未検証）: 追加の拒否条件: f25d5bcはJournalのoperationKind、intent.kind、成功・通知状態、generation、固定Journal sessionId、executionId・operationId・taskId・payloadDigestのcommand一致を要求する。さらにcommand/resultの構文、assignedRunnerIdと現在のrunner、handoffId、operationId、dispatchAttemptId、projectId、taskId、repositoryId、targetBindingId、assignedRunnerId、repositoryRunnerBindingId、snapshotId、payloadDigest、resultSequence、actionのcommand/result一致を検証する（crates/awop-runner/src/runtime/revert_delivery.rs:35-62、crates/awop-runner/src/transport/remote_cancel.rs:36-65）。現在の通信sessionIdは旧Journalの固定sessionIdと同一である必要はない。
- 報告（未検証）: 追加の拒否条件: ConfirmationのtaskId・projectIdとevidence内のtaskId・projectId・repositoryIdがJournalのcommandと一致し、evidence.snapshotIdがpayload.snapshotIdと一致する必要がある。不一致やrequest構文不正は送信せずUnknownとしてpendingを保持する。未通知、別generation、結果不一致も送信しない（crates/awop-runner/src/runtime/revert_delivery.rs:22-32, 152-165）。
- 報告（未検証）: 旧テスト入力との区別: 84ab9b8のtests/integration/awop-07-12-r6-remote-cancel-loop.test.ts:584-596, 669-675などはintegrationConfirmationにoutcomeのみを持たせ、Finalizerや送信をスタブ化している。旧Loopの挙動を示すが、配布版のscope照合を通る実Journal＋Confirmationの証拠にはならない。配布版のcrates/awop-runner/src/runtime/revert_delivery.rs:205-325のテストも旧ファイルを直接生成したものではなくRust Journal APIで構築したfixtureである。
- 報告（未検証）: 観測: 旧Loopは送信成功後にSessionが無効化されても送信済みを記録するテストを持つ（tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts:968-995）。配布版は応答後にcurrentを再確認し、無効ならterminal markerを書かず再試行する（crates/awop-runner/src/cancel/outbox.rs:139-154、runtime/revert_delivery.rs:299-320）。
- 報告（未検証）: 提案: 実際の旧Journalと完全な旧ProductionテストのConfirmationを固定fixtureとして配布版に読み込ませ、同一generationの再接続成功、各identity不一致、簡略Confirmationの保留を検証すると、移植互換性と追加条件を明確に区別できる。

## Follow-up

- なし
