# audit-plan-and-command-errors-group-dec02 実行Summary

- Task: audit-plan-and-command-errors-group-dec02
- Worker: slot-1
- Attempt: 2dd6ed94-fa19-400b-b148-50f184261130
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T14:31:05.589Z

## 実行結果

旧26d9455とRust 81a55d6の固定版、および保存済み比較結果を照合した。5ファイルの旧エラー識別と確認済み公開応答を整理したが、全エラー条件を公開入口まで対応付ける証拠は不足している。

## 変更Path

- なし

## 検証

- 固定commitの対象ソースと保存済みparity資料を読み取り照合: 両commitを確認。再ビルド、DB起動、外部接続、サービス操作は実施していない。error-contracts-and-responses.md:3,12,16は旧エラーの識別実測と、Plan競合の再読取り、Queue共有エラー、Outbox・Resultの全伝播経路が未照合であることを記録している。以下のソース行は旧26d9455またはRust 81a55d6、資料行はspec/docs/migrations/rust/2026-11-30-parity内を指す。
- request-plan-errors.ts: 判定：差あり、ただし10コード全体の変換は未確認。旧36–57行のrequestPlanControlFailureCodeはError、専用cause、既知messageを照合し、例外時もundefinedを返す。Rustの到達先はrequest_plan_read.rs:212とrequest_plan_revision.rs:156。通常の計画GET 34条件は応答一致、整数版の改訂成功・古い版の409も一致したが、数値表記とRunner紐付けなしで差がある。旧RUNNER_WAITING・REAPPROVAL_REQUIREDの内部エラー発生箇所は発見されていない。初期計画のscope、重複、競合、依存不可の各公開変換は未確認。内部コードをそのままHTTPへ公開するとは判定しない。出典：task-plan-review.md:3–17,31–35,45–55、request-plan-missing-runner.tsv:1–3。
- task-plan-repository-errors.ts: 判定：具体的な未確認条件あり。旧103–104行のisTaskPlanRepositoryErrorは発行済みオブジェクトの同一性を確認し、107–132行のfailはcode・field・reasonsを持つ内部例外を発行する。135–168行のfailInput、failScope、failApproval、failStaleVersion、failRequestState、failPlanNotFound、failConflict、failUnavailable、failInvariantはそれぞれ対応するcodeでfailを呼ぶ。旧11コードの識別実測はold-error-contracts.tsv:2–12。Rustの計画読取ではrequest_plan_read.rs:261–276が保存値不正をUnavailable、承認版不一致をPlanConflictにする。計画作成時の版競合からの再読取り、および各wrapperから各HTTP応答への対応は未確認であり、旧内部型・field・reasonsの公開を推定できない。出典：error-contracts-and-responses.md:16、source-link-rechecks.tsv:5。
- command-outbox-repository-contract.ts: 判定：差あり、全エラー経路は未確認。旧37–68行のfailCommandOutboxRepositoryは5種のcodeと任意fieldを持つ例外を発行し、71–75行のisCommandOutboxRepositoryErrorは発行済み同一オブジェクトだけを認識する。旧実測はold-error-contracts.tsv:21–25。結果配送から次命令を作る比較では初回・同一結果再送は両版204、次命令のID・操作ID等の衝突4条件は旧409、Rust 503だった。内部codeやfieldがHTTPへそのまま出るわけではなく、比較表の公開コードはTASK_TRANSPORT_INGRESS_REJECTEDとTASK_TRANSPORT_UNAVAILABLE。ほかの命令種別、5コードそれぞれの全伝播と失敗時状態は未確認。出典：grouped-source-reviews-dec02.tsv:2、workflow-result-replay-http.tsv:2–3,20–23。
- command-result-repository-contract.ts: 判定：具体的な未確認条件あり。旧52–85行のfailCommandResultRepositoryは8種のcodeを持つ例外を発行し、88–92行のisCommandResultRepositoryErrorは発行済み同一オブジェクトだけを認識する。165行のRESULT_SELECTは関数ではなく選択定数。旧実測はold-error-contracts.tsv:13–20。Runner結果配送では初回・再送、結果IDや内容の衝突などの比較済み条件で204または409と公開コードが一致し、後続命令衝突4条件では双方の保存8項目は不変だった。ただしResult保存失敗の種類ごとの応答と認可拒否時の監査は未確認。内部codeそのものの公開は確認されていない。出典：workflow-result-replay-http.tsv:2–16,20–23、grouped-source-reviews-dec02.tsv:3。
- queue-repository-contract.ts: 判定：具体的な未確認条件あり。旧36–37行のisQueueRepositoryAdmissionErrorは専用エラーの同一性を識別し、40–55行のfailQueueRepositoryAdmissionはrejection、reasonCodeとコピーしたretryAtを保持する。65–69行のqueueRepositoryErrorCodeは58–63行の4共有Errorとの同一性からcodeを返す。旧の15理由×再試行日時有無はadmission-error-codes.tsvで確認済み。Rustの通常受領はrunner_task_receipt.rs:288,421–427で拒否理由へ変換し、共通設定を使う資源上限の6,292条件は判定・理由等が一致した。4共有Errorそれぞれの公開処理への伝播は未確認であり、旧内部Errorの同一性はHTTP契約と区別する。出典：error-contracts-and-responses.md:10–16、queue-admission-and-slots.md:19–27。

## Findings

- 報告（未検証）: 計画改訂APIで整数値に相当する小数・指数表記を受けると、旧版はHTTP 200で命令を保存し、Rustは400で保存しない。通常の旧Web画面が送る整数表記は両版で通る。根拠：spec/docs/migrations/rust/2026-11-30-parity/task-plan-review.md:3–17。
- 報告（未検証）: 承認済み計画の改訂時にProjectのRunner紐付けがない場合、旧版は503 REQUEST_RUNNER_UNAVAILABLE、Rustは403 REQUEST_ACCESS_DENIEDを返す。双方とも命令は追加しない。旧側の認証・認可は許可済み依頼者を返す試験用実装を使用したという測定上の限定がある。根拠：spec/docs/migrations/rust/2026-11-30-parity/task-plan-review.md:49–53。
- 報告（未検証）: Runner結果の処理で後続命令のID・操作ID等が既存行と衝突する4条件では、旧版は409 TASK_TRANSPORT_INGRESS_REJECTED、Rustは503 TASK_TRANSPORT_UNAVAILABLEを返す。比較した保存8項目は両版とも不変。根拠：spec/docs/migrations/rust/2026-11-30-parity/workflow-result-replay-http.tsv:20–23。

## Follow-up

- 各内部エラー条件から製品入口までの対応を完了するには、保存済み証拠の不足箇所について、対象を限定した追加照合が必要。特にPlan作成時の版競合再読取り、Queue共有エラー4種、Outbox・Resultの各失敗と監査を確認する。
