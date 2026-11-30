# refactor-old-group4-cp-fixes-review 実行Summary

- Task: refactor-old-group4-cp-fixes-review
- Worker: slot-2
- Attempt: 51b6b6d0-1849-47c7-b0d8-3c496d229b07
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-28T08:42:28.110Z

## 実行結果

現行ソースの静的確認では、旧F1と旧F3の重複判断はともに解消されています。過去版との動作同値性や実行結果は、この読み取り専用レビューでは証明していません。

## 変更Path

- なし

## 検証

- 対象ソースのSHA-256確認と、指定範囲のソース・要件・テストの読み取り: 指定された3ファイルのハッシュはすべて一致。テスト、DB、ネットワーク接続、実装は実行していません。

## Findings

- 報告（未検証）: 旧F1 — 解消: src/control-server/persistence/command-outbox/command-replay-identity.ts:145 の sameCommandResultReceiptIdentity が、resultId、projectId、commandId、operationId、executionId、runnerSessionId、restoreGeneration、payloadDigest、resultStatus、resultSequence の等価性を所有しています。同ファイルのSHA-256は 9305a6e696e8d4af3e23d6b241cdf6abfcced4b2b484e88ab1134d960864b75f です。
- 報告（未検証）: 旧F1 — 境界とシリアライズ: src/control-server/workflow/finalizer/finalizer-commit-result-reconcile.ts:686 と src/control-server/persistence/command-outbox/command-result-repository-support.ts:223 は共有判定の後、それぞれ safeSummary を安定したJSON表現で比較します。Finalizer側は入力、Project、Command、Result、digestを検証し、保存後の照合と重複時のprojection検証も維持しています。同repository側は入力の準備、認可、Command整合性と適用可能性の検証を維持しています。summaryの比較実装は各境界に残っていますが、旧F1の対象であるscalar identityの重複ではありません。
- 報告（未検証）: 旧F3 — 解消: src/control-server/persistence/remote-cancel-handoff-repository.ts:186 の followUpSuccessfulResult が成功時の実際の分岐を所有し、Closeの確認とDeleteのterminal適用を担当します。同:435-447 の一致する再送と同:461-492 の新規結果の両方が、この同じ関数を呼びます。不一致はconflictとなり、成功以外はfollow-upを実行しません。
- 報告（未検証）: 旧F3 — 順序と失敗: 新規結果は同じSerializable transaction内で証拠参照確認、CAS更新、再読込の後にfollow-upを実行します。再送は既存結果の一致確認後にfollow-upを再実行します。follow-upはcommit前であり、commit後の外部dispatchと誤認すべきではありません。Runner入口では同:603-656 でoperation、claim、bindingと現在の権限を確認しています。
- 報告（未検証）: テストの静的証拠: tests/unit/awop-04-09-d1-commit-result-reconcile.test.ts:660 は全scalarの不一致とsummary読取前の短絡を確認するケースです。tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts:251 は新規・再送のfollow-up順序、conflictおよびrollbackを検査します。実行していないため、成功や実DBでの原子性は未検証です。
- 報告（未検証）: 対象ソースのSHA-256: finalizer-commit-result-reconcile.ts は bf740c1d6adbf207e79b54be96a54c26192fd16b7a5c5cd9d0a8dc81b4023c6b、command-result-repository-support.ts は 664f2d4a9be8935e9ac2f0e9b8460eb60cdd12c967769490b6f04a368db3e034、remote-cancel-handoff-repository.ts は 62222f7617bc7a444e95e0d0e92a8cd5ca508300c8f787c76017f792a3df9bf2。
- 報告（未検証）: 要件との照合: requirements/05-local-runner.md:143 は失効したRunner等の更新拒否と再送時の重複処理防止を、requirements/09-interface-and-artifacts.md:121 はFinalizer結果通知喪失時の実状態確認と結果再送を定めています。今回の結論は指定された二つの重複原因に限定した静的評価です。

## Follow-up

- なし
