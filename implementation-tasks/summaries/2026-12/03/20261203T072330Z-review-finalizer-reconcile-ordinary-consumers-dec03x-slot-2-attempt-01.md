# review-finalizer-reconcile-ordinary-consumers-dec03x 実行Summary

- Task: review-finalizer-reconcile-ordinary-consumers-dec03x
- Worker: slot-2
- Attempt: 86da0a77-a303-4ad0-bf7e-91f6d1693008
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T07:23:30.941Z

## 実行結果

旧版の通常製品呼出元と、旧版の再送処理、Rustの後続操作開始時の読取りを固定版で確認した。Rustの結果配送・再送実装は指定されたread scopeに含まれないため、既存のHTTP試験結果を報告できるが、Rustの再送時のDB読取り経路はコードで完結して追跡できなかった。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455; git rev-parse 81a55d6: 旧版26d945574c212d03804845a25b5774eaf7e9a23f、配布版81a55d666c0e65ed38a42e63d2a3379bce7da1dfを確認。固定版のソースと指定資料を読み取り専用で照合した。テストは実行していない。

## Findings

- 報告（未検証）: 観測・通常製品呼出元: 旧版の自動継続は finalizer-production-composition.ts:494, 949 で先行Commitの結果から createFinalizerCommitResultProjection を直接呼び、Push用の先行結果を作る。Push生成時の finalizer-push-pr-sequencing-contract.ts:565 は、入力が生のCommit結果の場合に reconcileFinalizerCommitResult と validateFinalizerCommitResult を間接的に呼ぶ。自動継続で作る投影済み結果は別分岐で扱われるため、すべての自動継続が reconcileFinalizerCommitResult を呼ぶわけではない。
- 報告（未検証）: 観測・単独APIとの区別: source-symbol-uses.tsv:3784 によると Commit投影には上記製品呼出元がある一方、createFinalizerCommitResultReconciler と requestFinalizerCommitReconciliation の製品呼出元は記録されていない。Push/Draft PRの createFinalizerPushPrResultReconciler、両 reconcile 関数、両 projection 関数、両 request reconciliation 関数にも通常製品呼出元は記録されていない。同ファイル:3809付近の利用一覧では単体API内の呼出しと試験を区別できる。PushとDraft PRの個別コマンドダイジェスト関数は finalizer-safety-audit.ts:333, 335 から製品利用される。
- 報告（未検証）: 観測・Commit結果本文とダイジェスト: 旧汎用 reconciler は finalizer-commit-result-reconcile.ts:421, 605, 641 で、結果から commitSha、actualContentIdentifier、contentMatches、status、errorKind、errorCode と命令識別情報を safeSummary 投影にする。receipt の payloadDigest は結果本文ではなく検証済みCommit命令のダイジェストであり、同一再送では共通の識別フィールドと safeSummary を照合する。これは通常Runner配送キューの結果本文・ダイジェストとは別の単独APIである。
- 報告（未検証）: 観測・Push/Draft PR結果本文とダイジェスト: 旧汎用 reconciler は finalizer-push-pr-result-reconcile.ts:610, 689, 697, 775 で各結果の投影を safeSummary に入れ、payloadDigest にはそれぞれ検証済みPushまたはDraft PR命令の stable JSON のSHA-256を使う。同一再送の比較は共通識別フィールドと safeSummary で行う。これらのreconcilerは通常配送の呼出元としては確認できない。
- 報告（未検証）: 観測・旧通常配送の再送: runner-finalizer-command-queue.ts:642, 665, 706 は runnerFinalizerCommand の projectId・operationId で行を読み、commandの payloadDigest、対象・世代・Runner等を確認する。resultPayload を命令に対して解析し、保存済み本文の resultId と、新着結果本文から計算したダイジェストを保存列 resultDigest と照合する。一致時は保存済み本文で継続処理を再度呼び、operationId と resultId を含む DUPLICATE を返す。初回は resultId、resultPayload、resultDigest を同じ行に保存する。CommitとPush/Draft PRに共通する通常配送経路であり、汎用 reconciler の命令ダイジェストとは意味が異なる。
- 報告（未検証）: 観測・Rustの後続操作: browser_finalizer_start.rs:212-259 は public.runner_finalizer_commands の operation_id、command_payload、payload_digest、result_id、result_payload、result_digest を project、task、snapshot、execution、restore generation、operation で読み、命令と結果を解析してそれぞれのダイジェストを検証し、成功した結果の completion を返す。同ファイル:270-281 ではPush開始時にCommitの completion、Draft PR開始時にCommitとPushの completion を読み、Commit SHAとremote headを照合する。これは後続操作開始時の読取りであり、結果再送受付そのものの実装ではない。
- 報告（未検証）: 観測・既存HTTP試験: finalizer-delivery-replay-and-audit.tsv:2-7 は Commit、Push、Draft PR の同一結果再送で旧版・Rustとも200/DUPLICATE、別結果IDでは200/REJECTED/OPERATION_RESULT_MISMATCHと記録する。同資料:13 は保存済み結果の照合値だけを変更したCommit再送で、旧版がREJECTED、Rustが503/FINALIZER_COMMAND_QUEUE_UNAVAILABLEと記録する。これらは既存試験の結果であり、今回の再実行結果ではない。

## Follow-up

- Rustの通常結果受付と再送時に読むテーブル・列、CommitとPush/Draft PRそれぞれの結果本文とダイジェストの実装を完結して照合するには、81a55d6の該当Runner配送ソースをread scopeに追加する必要がある。
