# refactor-claim-wait-runtime-review 実行Summary

- Task: refactor-claim-wait-runtime-review
- Worker: slot-1
- Attempt: 4b293246-100f-4d7e-a717-41ce29902a23
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-28T08:19:23.106Z

## 実行結果

読み取り専用レビューを完了しました。待機再開の独立した判断軸の混在を2件、caller-owned transactionのsavepoint処理の分散を1件報告します。いずれも保守性上の指摘であり、現行動作の不具合を確認したという意味ではありません。

## 変更Path

- なし

## 検証

- shasum -a 256 対象2ファイル: waiting-resumeは697db9938e67ed0de205f48ff2a498c78119959c29e92f4c4fcf9368a0d227a1、runtimeは14f377f63368eeca0f6befc3429bd109d65d490cc27abfc38bca7b0f910ffe44で、指定版と一致。
- テスト実行: 契約に従い実行していません。DB、ネットワーク、編集対象のclaim-reservation-transaction.tsにもアクセスしていません。

## Findings

- 報告（未検証）: 【保守性】waiting-resume SHA 697db9938e67ed0de205f48ff2a498c78119959c29e92f4c4fcf9368a0d227a1 の src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts:315、:352、:399。Claim、旧Execution、旧Leaseの各一致判定に、project/task/claim/runnerの識別、statusとreleasedAtの状態、restore generation、contract versionが混在する。特に旧Executionの状態判定はrestoreRebindの例外と世代判定に依存し、復旧条件の変更時に識別境界まで同時に読み解く必要がある。最小案は既存の読み取り直後に、識別・状態・世代/contractの意味別guardを同じ順序で置くこと。projectIdとtaskIdなど同じ識別軸の検証はまとめてよく、DB検索後の防御的再検証は削らない。既存の tests/integration/awop-06-08-resume-priority-execution.test.ts:882 は旧Execution・旧Lease・新Session等の不整合と無書き込みを確認し、:1033 はrestore成功を扱う。抽出時はロック→Taskと認可→current generation→Claim→旧Execution→旧Leaseの読取順、RESUME_NOT_ALLOWED、旧ExecutionのWAITINGとINVALIDATED/rebindの違いを維持する。
- 報告（未検証）: 【保守性】同waiting-resume版の :412 と :462。Decision回答の存在、回答者/Runner/Sessionの識別、generationの一致、同一Session再開の許可が一つのboolean連鎖に含まれ、さらにrestore時は旧・新Sessionそれぞれの存在、識別、generation、接続状態を複合判定する。回答とSessionの規則を変更する際、異なる失敗条件を同じ一致判定として修正漏れしやすい。最小案はdecisionWaiting時の回答存在・識別・世代のguardと、同一Sessionを許す判断を局所的に明示し、restore Sessionも存在後に識別/世代と接続状態を区別すること。回答取得はdecisionWaiting時だけ行い、旧・新SessionのPromise.allはrestoreRebind時だけ行う現行順序を保つ。認可・generationの先行確認、拒否コード、fail-closed動作を変えない。既存の tests/integration/awop-06-08-resume-priority-execution.test.ts:731、:882、:1033 は認可失効、無効な新Session、restore成功を検証するが、回答の各識別軸と同一Session例外をこの調査範囲のテストで十分に保証しているかは未確認。
- 報告（未検証）: 【保守性】同waiting-resume版の :789 と runtime SHA 14f377f63368eeca0f6befc3429bd109d65d490cc27abfc38bca7b0f910ffe44 の src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-runtime.ts:119。caller-owned transactionのsavepoint開始・rollback・releaseが二つの所有者に分散している。runtime側は開始・cleanup失敗をsavepointFailureとして分類し、cleanup失敗時には元エラーも保持する一方、waiting-resume側は独自の固定名と例外処理を使うため、失敗時の優先順位が異なる。変更時に片方のrollback境界やエラー分類だけを更新するリスクがある。最小案は既存の差を明文化した上で、共通化が現行の各エラー契約を維持できる場合に限りsavepoint操作の共通部分を局所抽出すること。単純にruntime側へ置換してエラーを変えない。SAVEPOINT→処理→成功時RELEASE、失敗時ROLLBACK→RELEASE、caller-owned conflictの即時伝播、standaloneだけの最大3回retryと最終エラー変換を維持する。tests/unit/awop-06-02-claim-reservation-transaction.test.ts:319 はruntime側のsavepoint失敗を、tests/integration/awop-06-08-resume-priority-execution.test.ts:789 と :832 は再開のcaller-owned rollbackを確認する。再開側のSAVEPOINT/ROLLBACK/RELEASE自体の失敗と元エラーの優先順位は既存テストでの保証を確認できていない。
- 報告（未検証）: 確認範囲: 対象2ファイルを全行、requirements/06-task-assignment.mdの該当箇所、decision-state-maintainability・readable-maintainable-code・choose-effective-testsの指針、および関連するunit/integrationテストを確認した。要件は明示的再開、新Execution、最新条件の再確認を規定する。restoreのCAS条件とpost-CAS検証はatomicな保護として扱い、単なる同一軸の識別比較やトランザクションの長さ自体は指摘していない。
- 報告（未検証）: 不要コードについては対象2ファイル内を確認したが、公開aliasやruntime末尾の孤立したコメントの削除に必要な全利用経路・差分の証拠は範囲内で得られず、削除対象と断定していない。テストの実行結果やCIでの実行状況は未確認。

## Follow-up

- なし
