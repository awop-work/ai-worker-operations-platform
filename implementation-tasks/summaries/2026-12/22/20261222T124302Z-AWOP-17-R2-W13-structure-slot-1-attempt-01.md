# AWOP-17-R2-W13-structure 実行Summary

- Task: AWOP-17-R2-W13-structure
- Worker: slot-1
- Attempt: 042332e6-5fda-480f-91ce-a311ccac7015
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-22T12:43:02.269Z

## 実行結果

4件の統合後の構造レビューを完了した。修正履歴の取得、提出先変更後の再検証、Protocolの固定版、追加調査の結果送信、評価集計、CIの専用DB準備に計6件の問題がある。実装変更、試験の再実行、外部接続は行っていない。

## 変更Path

- なし

## 検証

- 対象RepositoryのAGENTS.md、review-agent/SKILL.md、wave-review.md、正式Ticketと関連要件・設計を静的照合: AWOP-17-10-C17、17-14-C36、17-18-C15、17-18-C16と先行Ticketを確認した。requirements/04-workflow.md:145-159、requirements/15-improvement-proposals.md:53-68、requirements/12-acceptance-scenarios.md:174-181,367-373,452-460を判定基準とした。
- git rev-parse HEAD、git status --short -uall、git diff HEAD、git diff bebbc4990533 2fa85bca2a3f を指定範囲内で確認: Control Planeは3236c9c1d589、Runnerはd1c4f2ceb725、Workflowは2fa85bca2a3f。未追跡の移行2件、検査元のDB試験、Runnerのvalidation_rerun.rs、vendorの追加モジュールと試験を確認した。
- Control Planeのtask_repair.rs、task_repair/resume.rs、runner_task_command_claim.rs、runner_task_read.rsとRunnerのruntime/repair_handoff.rs、runtime/result.rsを照合: 評価の受付と履歴保存は同じ取引内で行われる。履歴閲覧と命令取得には本人・権限・契約版の照合がある。通常の再計画時にRunnerが要求する履歴取得とサーバー側の取得条件が一致しない。runner_task_receipt/repair_test.rs:1178-1335には失敗時の巻き戻し、同時再送、閲覧権限失効、再承認との競合の試験がある。
- Control Planeのrunner_task_workflow_replay.rs、task_submission/validation.rs、tests/validation/check_sources.rs、Workflowのexecution_result/checks.rs、revalidation.rsとRunnerの再実行・Journal処理を照合: 承認済み計画、再利用元の直接参照、失効、復元世代、提出先選択版を確認した。409は該当命令と結果IDに結び付けられ、Runnerは再実行前に記録を比較して更新する。tests/stages/repair.rs:2622-2639,2990-3090に再起動、再送、実行不能、再度の拒否を扱う試験がある。再選択後の新しい修正履歴の受付と追加調査の送信に問題がある。
- Control Planeのtask_submission/verification.rs、task_submission/integration.rs、runner_finalizer_automatic_test/submission.rs、runner_finalizer_queue_test.rsとWorkflowのexecution_result/snapshot.rs、checks.rsを照合: 完了後の照合は実行版が1だけ進んだ場合に限定され、保存済みの統合結果と一致した場合に重複応答を返す。submission.rs:183-194,1093-1153には手動・自動の同時再送、内容変更、根拠失効の試験がある。これらの試験では評価受付の一部をWorkflowへ直接渡している。
- Cargo.toml、Cargo.lock、Protocolの4e498bb2ea38と940e5eb5657fの許可範囲内の差分、Runnerのworkflow/validation.rs、workflow/content.rs、runtime/result.rsを照合: Runnerは共有許可、対象内容、環境、条件と実測値を照合し、実行済みの検査だけにobservationsを付加する。送信前の検査と保存済み結果の再送経路を確認した。Control Planeの直接依存にはこの追加項目がない。
- Workflowのsrc/execution_result/evaluation_metrics.rs、tests/support/evaluation_metrics.rs、tests/support/check_reuse.rsと関連する永続化処理を静的照合: 条件単位の重複排除、期間、独立性、矛盾、取消し、分母0件の処理を確認した。AC-32の6件と取消し後の件数を検査する試験がある。提出先の再選択による旧命令の失効が集計対象にも影響する。
- Control Plane、Runner、Workflowの.github/workflowsと対象DB試験の登録・前提を照合: Control PlaneのCIはvendorのreceipt_databaseを--ignoredで一括実行するが、追加されたcheck_reuse_snapshot_races用のDBと接続設定を準備していない。新規のControl Plane側専用DB試験についてもCIでの明示的な実行指定を確認できなかった。実際の試験結果は未検証。

### 受け入れ条件ごとの報告（最終判断前）

- 条件 1  met  検証 [1,2,3,4,5,6,7]  4件の責務、依存版、認可、履歴・検査記録の所有者と副作用を照合した。新たな循環依存は確認されず、境界間の不一致を個別に報告した。
- 条件 2  met  検証 [3,4,5,6,7,8]  修正履歴から次命令、検査再利用と失効、409と再開、手動・自動の完了後再送、独立検証と集計を失敗・競合試験まで静的に追跡した。
- 条件 3  met  検証 [1,2,3,4,5,6,7,8]  確認対象、正常・失敗経路、成立条件、影響、最小修正範囲と未実施の検証を区別した。後続の集計API接続と仕様ステータス更新は評価対象外とした。

## Findings

- 報告（未検証）: [P1] 通常の再計画でも確定済み履歴を取得できるようにする — control-plane/crates/awop-control-plane/src/task_repair/resume.rs:442-479、runner_task_command_claim.rs:173-198。AC-26。初回評価に未達・未確認が残ると、Runnerのruntime/repair_handoff.rs:1070-1077,1544は再計画前にtasks/read?repair=1を呼ぶ。サーバーは本人の再指示によるEXECUTEと再開先の先頭STARTしか受け付けないため、通常のSUPERVISIONでは履歴を取得できず停止する。Runnerのtests/stages/repair.rs:295-327の模擬応答はこの条件を再現していない。現在の発行済み命令と本人・権限・契約版を照合した通常の引き継ぎ用読取を追加し、再指示の証明とは分ける。再評価時にはBrowser向けの検証ID置換をRunnerの履歴照合に適用しない。
- 報告（未検証）: [P1] 提出先の再選択後に旧検証を現在の修正履歴から除外する — control-plane/crates/awop-control-plane/src/task_repair.rs:89-134,794-810。AC-13とAC-26。評価合格後に提出先を変更するとWorkflowのexecution_result/revalidation.rs:198-231は旧命令を失効させ、Runnerのruntime/repair_handoff.rs:901-930は当該実装の旧検証を修正回数から外す。サーバーは旧合格を末尾に残すため、新しい検証報告のpreviousResultIdが一致せず、評価受付時の補完もProtocolのbrowser/task_repair.rs:75-83に拒否される。旧記録を保存したまま、現在の検証系列を選択版に合わせて投影する。tests/validation/check_sources.rs:729-761の往復変更試験を、新しい実検証と評価の受付まで延ばす。
- 報告（未検証）: [P1] Control Planeの受信側Protocolを独立検証の送信版に揃える — runner/crates/awop-runner/src/workflow/validation.rs:272-284、control-plane/crates/awop-control-plane/Cargo.toml:11、Cargo.lock:234,333。17-18-C15。RunnerとWorkflowは940e5eb5657fを使うが、Control Planeの直接依存は4e498bb2ea38のまま。旧schemas/runner/task-workflow.schema.json:80-85はEXECUTEDの追加プロパティを拒否する。実測値を含む正規の報告がrunner_execution_details.rs:7-9の解析を通過できない。直接依存とlockを同期し、observations付き報告を実際の受付関数に渡す試験を追加する。後続の集計API接続は不要。
- 報告（未検証）: [P1] 追加調査の要約確定後に送信用ダイジェストを保存する — runner/crates/awop-runner/src/runtime/stage_execution.rs:1055-1061,1163-1165、runtime/result.rs:542-554。AC-26。検査計画付きの追加調査で新しい実測が得られないと、runtime/repair_handoff.rs:1304-1314が計算済みの報告のsummaryをNO_EVIDENCEへ変更する。保存済みreportDigestと一致しなくなり、通常送信も再送もHTTP送信前に失敗する。Workflowのexecution_result.rs:442-470が待機を確定できない。Runner内部で要約を確定した後、Journalへの保存前に最終報告のダイジェストを計算する。計画付きで前回と同じ結果を返す追加調査を試験する。
- 報告（未検証）: [P2] 提出先の再選択で受理済みの評価を集計から落とさない — workflow/src/execution_result/evaluation_metrics.rs:201-204。17-18-C16とAC-32。元の評価が期間内に受理され、結果と継続の証明が残っていても、execution_result/revalidation.rs:198-204は提出先変更時に評価命令をINVALIDATEDへ変更する。集計がACKNOWLEDGEDだけを選ぶため、過去の条件別判定が分母から消える。結果と継続の一致による受理確認を維持し、後から実行許可だけ失効した判定も抽出する。再選択前後で元の判定件数が維持されるDB試験を追加する。
- 報告（未検証）: [P1] 統合CIに検査再利用の競合試験用DBを用意する — control-plane/vendor/workflow/awop-workflow/tests/support/check_reuse.rs:146-159、.github/workflows/ci.yml:232-240,422-423。17-14-C36の専用DB検証。更新されたvendorのreceipt_databaseはcheck_reuse_snapshot_racesを含み、CIの--ignored一括実行対象になる。fixture_poolはtests/support/database.rs:4-7でdatabase-check-reuseの読み込みを必須とするが、CIにawop_cp_check_reuseと対応する接続設定の作成がないため、試験開始時に失敗する。既存の移行済みfixtureから専用DBを複製し、対応する接続設定を生成する。これは静的に確認した前提不足であり、CIの実行結果は未確認。

## Follow-up

- Coordinatorに6件の修正判断を依頼する。特に通常の評価引き継ぎと提出先再選択は、Runnerの模擬応答とWorkflow直接呼び出しの間にあるControl PlaneのHTTP受付を通して確認する。
- 専用DBでの修正後の回帰確認には、新規のtask_repair_evaluation_http、validation_sources_http、validation_unknown_http、手動・自動のplanned_validation_replayを含める。今回のレビューでは試験を実行していない。
