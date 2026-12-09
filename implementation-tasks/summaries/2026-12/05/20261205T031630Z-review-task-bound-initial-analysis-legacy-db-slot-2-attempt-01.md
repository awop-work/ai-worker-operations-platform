# review-task-bound-initial-analysis-legacy-db 実行Summary

- Task: review-task-bound-initial-analysis-legacy-db
- Worker: slot-2
- Attempt: 49be893d-8501-4484-b5de-64a2cd996630
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-05T03:16:30.057Z

## 実行結果

調査した production の初期分析 producer では task-bound binding を発行する経路を確認できず、Task なしの Runner wire 契約に task-bound 初期分析を追加する根拠も確認できなかった。ただし、過去の production 入口と restore の全経路を指定された read scope 内で確定できなかったため、既存データの到達可能性は最終判定できない。ファイル変更や DB 操作は行っていない。

## 変更Path

- なし

## 検証

- git grep と git show による 26d945574c212d03804845a25b5774eaf7e9a23f および a1c1a783ff0ef7706cd129f3a48cbc4a2f2f60ab の限定調査: migration、binding writer、Runner transport、producer の該当箇所を読み取り専用で確認。テストや publication は実行していない。

## Findings

- 報告（未検証）: 観測: 26d9455 の prisma/migrations/00000000000017_awop_08_04_analysis_task_evidence/migration.sql:2-21 は既存 binding が空であることを要求した上で task_id を必須にし、Project 内 Task への外部キーを設定する。00000000000050_awop_09_19_c23_project_initial_analysis_correlation/migration.sql:1-12 は後に nullable に変更するが、既存 task_id を書き換えない。00000000000053_awop_09_19_c33_d3_initial_analysis_repository_binding/migration.sql:1-21 は旧行の repository_runner_binding_id を推測して補完せず NULL のままにする。これらはスキーマと移行上の可能性を示すが、実際の production producer の存在を証明しない。
- 報告（未検証）: 観測: a1c1a78 の src/control-server/analysis/initial-analysis.ts:538-598 は指定 Task を binding repository に渡し、src/control-server/persistence/baseline-draft-repository.ts:1588-1619 は snapshot.taskId を insert する。しかし同 commit の src/control-server 内検索では、このサービスの定義と wrapper 以外に production caller を確認できなかった。低レベル API と DB insert が存在することだけでは、通常の shipped system がその行を生成したとは結論できない。
- 報告（未検証）: 観測: 26d9455 の src/control-server/persistence/analysis-binding-repository-store.ts:192-193,251-306 の insert は snapshot.taskId を保存する。src/control-server/persistence/analysis-binding-repository-snapshot.ts:570-579 は非 NULL Task を同じ Project、EXPLORE kind、対象 Repository に制限する。通常 Task の登録可能性と、初期分析 API からその Task ID を実際に渡せることは別の条件である。
- 報告（未検証）: 観測: 26d9455 の src/control-server/analysis/automatic-initial-analysis.ts:163-164 の確認済み production start は taskId を渡さない。同じ tree の src/control-server 内で createInitialAnalysis の実 caller として確認できたのはこの automatic producer である。一方、analysis/initial-analysis.ts:915-1007 の内部サービスは optional taskId を受けて insert に渡せるため、他の composition や過去の API 入口を確認せず、この観測を全履歴の不可能性とは扱えない。
- 報告（未検証）: 観測: 26d9455 の runner/initial-analysis-runner-transport.ts:254-258 は taskId 付き command を拒否し、:410-416 は taskId または executionId 付き結果 envelope を拒否する。initial-analysis-production-transport.ts:132-173 の claim は既存 row の taskId を command 入力に渡すため、非 NULL なら同じ拒否に至る。C25 ticket の受入条件も Task ID なし Command と受領・重複受領・安全停止を指定する。
- 報告（未検証）: 観測: 旧 transport の runner/initial-analysis-runner-transport.ts:470-505,590-660 は Project、Repository、Repository Runner Binding、analysis binding、Runner、analyst、基準 snapshot を照合するが、binding.taskId は比較しない。そのため、他の認証・状態条件を満たす非 NULL task_id 行が存在すれば、taskless の RECEIVED／DUPLICATE は delegation 完了、SAFE_STOPPED は binding 失効と失敗記録を起こし得る。Draft ingress は runner/initial-analysis-runner-draft-ingress.ts:106-110,232 で task-bound row と taskId 付き Draft を拒否する。progress reporter は runner/initial-analysis-progress.ts:45-50,81-93,123-135 で identity と状態を検証して更新するが、row.taskId を条件にしていない。
- 報告（未検証）: 観測: 現行 working HEAD 3dc0c73554354d78095da29ef63d72f339b6bad8 の crates/awop-control-plane/src/runner_initial_analysis_messages.rs:123-141 は結果と Draft の共通 binding 読込に task_id IS NULL を要求する。:160-175 は結果 identity を照合し、:176-235 は受領または安全停止を反映する。runner_initial_analysis_claim.rs:142-172 は task-bound candidate を選択すると SERVICE_UNAVAILABLE を返す。したがって差異は旧行の存在と他の認証・状態条件を前提とする。
- 報告（未検証）: 提案: task-bound 初期分析の新しい wire 機能を設計する前に、過去の production composition と restore 経路を特定し、実在可能な行が repository_runner_binding_id、status、delegation state、期限、Runner identity を満たし得るかを調べる。到達可能なら、旧 TypeScript と Rust の同一 DB snapshot に対する RECEIVED、DUPLICATE、SAFE_STOPPED、progress、Draft の差分を専用 test DB で検証する。fixture のみを到達可能性の証拠にはしない。

## Follow-up

- 過去の HTTP route・production composition と restore 実装を含む、追加の明示的な local read scope が必要。現 scope の検索では restore が task_id を保存・変換する全経路を確定できず、過去の shipped producer も完全には除外できない。
- 現行 Rust の progress 受信実装は指定 read scope に含まれていないため、旧 progress 更新との差分は未確認。必要なら対象ファイルを read scope に追加する。
