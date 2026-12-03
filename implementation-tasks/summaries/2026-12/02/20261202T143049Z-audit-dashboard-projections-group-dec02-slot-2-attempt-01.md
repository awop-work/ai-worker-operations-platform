# audit-dashboard-projections-group-dec02 実行Summary

- Task: audit-dashboard-projections-group-dec02
- Worker: slot-2
- Attempt: 302ac7f8-01a2-41ed-8585-6b20f66cd8dc
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T14:30:49.457Z

## 実行結果

旧版 26d9455 と Rust 81a55d6 の保存済み比較を確認した。タスク詳細の表示不能と Map 承認欄の証跡表示について製品出力の差を確認した。5ファイルの全実行時関数について、SELECT から JSON までの対応付けは完了していない。

## 変更Path

- なし

## 検証

- 固定版の git show / git grep と保存済み比較表の読取: 旧 26d945574c212d03804845a25b5774eaf7e9a23f、Rust 81a55d666c0e65ed38a42e63d2a3379bce7da1df を確認。再ビルド、DB起動、外部接続、テスト再実行は行っていない。
- route-serialization-primitives.ts の照合: 判定: 差あり。ただし直接関数比較と HTTP 到達性を区別する。旧 26d9455 の isRecord、read、invalidOptionalField、invalidOptionalProjection、invalidCreator、safeString、nullableString、isValidNullableString、safeName、requiredBoolean、requiredInteger、requiredArray、validIso、nullableIso、readPayload、validProjectId、validTaskId は同ファイル 5–119 行。保存済み dashboard-primitive-inputs.tsv は37入力を ID・文字列・日時検査に対応付け、例えば trial/value は旧 ID で許容、Rust ID で拒否。ただし URL 経由の到達は未確認。task-detail-replay-and-recovery.md:42–48 と dashboard-validation-dates.tsv:10–20 は保存結果の HTTP 差を別に確認している。各補助関数の全呼出元と Rust 分岐の個別対応は未完了。
- route-serialization-map-change-approval.ts の照合: 判定: 差あり。旧 serializeMapChangeApproval は 26d9455 同ファイル:44、Rust は 81a55d6 browser_dashboard_map_approval.rs:57–94 の候補 SELECT、:366–419 の関連行取得、:452–550 の投影、:646–695 の証跡投影を経て browser_dashboard.rs:223 の mapChangeApproval に到達する。map-domain-comparisons.md:59–70 と dashboard-map-approval-fields.tsv:2–23 に通常の承認待ち、終了ゲート、旧 Map 版証跡などの比較がある。14トップレベル項目の対応は integration-artifact-requirements.md:48 に記録されるが、複数不一致理由の表示優先順は未実測。APPROVED 変更セットと REQUESTER 役割の保存状態について通常操作での生成は未確認。
- route-serialization-task-details.ts の照合: 判定: 差あり。旧 serializeMapVersion、serializeInitialAnalysis、serializeProjectMap、serializeValidation、serializeOperation、serializeCancelCleanup は 26d9455 同ファイル:19、:59、:95、:119、:132、:150。Rust は browser_dashboard.rs:217–224 で公開 JSON を組み、検証結果は browser_dashboard_details.rs:406–429 で変換する。dashboard-validation-dates.tsv:2–23 では空・単一・配列・入れ子の通常形と不完全項目の失敗が一致し、4形式の日付とスラッシュを含む target は旧200・Rust503。Map、operation、cancelCleanup の各条件と Rust SELECT の完全な個別対応は未確認。
- project-dashboard-read-model-integration-mapping.ts の照合: 判定: 差あり、ただし一部は投影関数比較に限る。旧 creatorDisplay、artifactMap、publicEvidenceText、evidenceSummary、artifactTaskMap、evidenceMap、integrationSummaryRecord/String/OptionalString/CommitSha/Digest/Timestamp/PullRequestNumber/PullRequestUrl、integrationSnapshot、integrationEvidence、integrationConfirmationMap、validationItem、validationItems、validationMap は 26d9455 同ファイル:37–548。Rust は browser_dashboard_details.rs:93–135、:281–345 の artifact/evidence SELECT と JSON、:352–429 の要約・検証変換、および browser_dashboard_integration.rs:20–29、:63–125 の統合確認に対応する。dashboard-evidence-comparisons.tsv:2–34 は通常文・日本語の一致と文中 API パスの要約差を記録。integration-artifact-requirements.md:42–48 の ID null/空文字と日時の差は DB 取得後の製品関数を使った比較であり、HTTP 全経路の実測とは扱わない。各 helper の全分岐対応は未完了。
- project-dashboard-read-model-map-mapping.ts の照合: 判定: 具体的な未確認条件あり。旧 readRepositoryRow、readMapRootRow、readMapVersionRow、readAnalysisBindingRow、readBaselineDraftRow、readRunnerIdentity、readProjectRunnerIdentity、readableMapVersion、readableDraftVersion、initialAnalysisProgressProjection、mapStatus、disabledReason、projectMapProjection は 26d9455 同ファイル:53–590。task-detail-replay-and-recovery.md:13–17 と map-repository-display-inputs.tsv は表示文字列の長さ・空白を5 GETで比較し、長い基準ブランチは DB 直接投入で、通常の登録入力は512単位に制限されると記録する。これを通常操作で生じる製品差とは判定しない。各関数から Rust の SELECT、復元世代、状態選択、JSON までの対応は未完了。

## Findings

- 報告（未検証）: 有効なタスクのタイトルまたは概要に「GET /api/tasks」や「30 requests /second」を含むと、旧版は200で表示するが Rust は503 PROJECT_DASHBOARD_UNAVAILABLE を返す。同一 Project 内の別タスク詳細にも影響する。正式な計画受領から保存・表示まで確認済み。根拠: spec の docs/migrations/rust/2026-11-30-parity/task-detail-replay-and-recovery.md:3–11、dashboard-task-text-and-states.tsv、task-plan-dashboard-roundtrip.tsv；Rust 81a55d6 browser_dashboard.rs:99–115、:324–338、:466–484。
- 報告（未検証）: 同じ Project・Task・復元世代の過去 Map 版の確認済み証跡を、旧版は Map 変更承認欄に表示するが Rust は除外する。ゲートがその証跡を明示参照する場合、Rust は承認欄全体を省く。根拠: spec の docs/migrations/rust/2026-11-30-parity/map-domain-comparisons.md:59–68、dashboard-map-approval-fields.tsv:2–6、dashboard-map-approval-evidence-limits.tsv；Rust 81a55d6 browser_dashboard_map_approval.rs:646。

## Follow-up

- 残る受入条件を満たすには、5ファイルの各実行時関数について旧条件、Rust の SELECT・変換・JSON、保存済み出力または未確認条件を個別に対応付ける必要がある。
- 検証結果の日時形式差は保存済みデータの詳細 GET で確認されているが、現在の Runner が当該形式を生成するかは未確認。統合確認欄の差も保存済みの投影関数比較であり、HTTP 到達の証拠は別途必要。
