# remove-staging-fixed-command-scope-review 実行Summary

- Task: remove-staging-fixed-command-scope-review
- Worker: slot-1
- Attempt: c4b7f5c5-661e-4312-a036-e7332b48cc16
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T09:26:37.018Z

## 実行結果

指定されたローカル差分では、#175 の Runner 候補に対する TASK_EXECUTE の有効性確認が、デモ固有ではない認可修正です。固定 Staging デモを除去する際も維持すべきです。

## 変更Path

- なし

## 検証

- git diff f72d5ef 3136fdf -- 指定された read scope: ローカル Git オブジェクトの差分を読み取り専用で確認。テストは契約に従い実行していません。

## Findings

- 報告（未検証）: 【観測・維持対象】#175 の automatic_analysis.rs の hunk `@@ -141,7 +192,7 @@` は、候補 Runner の所有者に対する TASK_EXECUTE の照合へ `AND p.enabled` を追加しています。f72d5ef の同ファイル 141–145 行では権限行の存在と version だけを確認しており、無効化済みでも候補になり得ます。3136fdf の同ファイル 192–196 行の条件は全 Project に適用され、デモ判定に依存しません。
- 報告（未検証）: 【観測・TS との比較】f72d5ef の src/control-server/analysis/initial-analysis.ts 19–21、915–954 行は、Project 側の PROJECT_SETTINGS_MANAGE と Runner 側の TASK_EXECUTE を別々に認可します。automatic-initial-analysis.ts 49–53、128–175 行は Project 権限の enabled を確認し、拒否された候補に binding がなければ次の候補を試します。Rust の f72d5ef automatic_analysis.rs 188–199 行も登録者の PROJECT_SETTINGS_MANAGE に `p.enabled` を要求しており、#175 の候補側条件はこの既存の認可構造と整合します。TS の Runner 認可ポート内部は指定 read scope 外のため、その実装までは確認していません。
- 報告（未検証）: 【観測・既存テスト】f72d5ef の automatic_analysis.rs の `durable_registration_waits_for_live_authority_and_consumes_once`（384–455 行）は、Runner の利用可能性、古い heartbeat、無効な PROJECT_SETTINGS_MANAGE、競合時の一度だけの消費、既存 binding の再発行抑止を検証しています。3136fdf の 568 行以降にも一般ケースとして残っていますが、TASK_EXECUTE の無効化はこの一般テストでは検証していません。3136fdf のデモテストは TASK_EXECUTE 無効時の待機を確認しているため、デモテスト除去時には同条件を一般ケースへ残すことを提案します。この DB テストは isolated PostgreSQL が必要として ignore 指定されています。
- 報告（未検証）: 【観測・デモ専用】#174 の runner_task_command_claim.rs の marked／selected による claim 制限、receipt_workflow_start.rs の marked command に対する approved／pinned_inputs 検査、runner_task_receipt.rs の選択デモに対する RECEIVE・CODEX 制限と REPOSITORY_COMMAND 化は、いずれも staging_demo に結び付いた追加です。request_digest の可視性変更は同 hunk の一般的な計算処理自体の変更ではありません。
- 報告（未検証）: 【観測・分離時の注意】#175 の automatic_analysis.rs の probe、NeedsDemoHead、固定 revision の検証・整合処理はデモ専用です。一方、同じ hunk 内の commit 形式検証、restore generation、現在の Map Root、登録者の権限、候補選択、既存 binding の扱い、transaction と要求消費は f72d5ef に既存の一般動作です。関数分割を戻す場合も、これらの動作と上記 `p.enabled` を保持する必要があります。

## Follow-up

- なし
