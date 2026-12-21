# R2-W10-integration-scope 実行Summary

- Task: R2-W10-integration-scope
- Worker: slot-2
- Attempt: 7350767b-5b18-4e27-94e4-e89ad93442fb
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-20T17:17:06.124Z

## 実行結果

通常受領から2リポジトリの完了までを静的に追跡しました。Workflowには複数リポジトリの結果を集約する処理がありますが、受領・命令発行・取得と検証版の照合に単一リポジトリの制約が残っています。非基準提出先の審査記録は試験だけが生成し、PR作成後の自動照会と結果受信も未接続です。Workflowのマージ前後は一致しました。Control Planeは指定ツリーとの一致まで確認し、マージ後の版はローカルにないため未確認です。

## 変更Path

- なし

## 検証

- git rev-parse HEAD および対象ソースのツリーID照合: spec ff9d767bb20c、Control Plane c931e672fd63 の src 3162d15bf4c1、Workflow ad5c80e1e3ad を確認。Runner a6deedc5f479、Protocol ef78f92d3a12 を参照。
- git diff --quiet phase-2/r2-w09 ad5c80e1e3ad -- src（Workflow）: 差分なし。マージ前 8f245df8f4da とマージ後の src はともに 1dbc1140efa2。
- git diff --name-only HEAD -- 対象ソース、およびローカルGit参照の照合: 対象作業版に追跡差分なし。Control Planeのローカルdevelopは8758184で、指定版のマージ後に相当する参照を確認できなかった。
- rg -n --heading、nl -ba -w1 による要件・実装・SQL・試験の静的照合: 指定範囲のみ確認。編集、テスト、ビルド、DB接続、外部通信は実施していない。

## Findings

- 報告（未検証）: 【要件】spec implementation-tasks/17-phase-2/tickets/AWOP-17-14-C5.md:43-66、requirements/04-workflow.md:137-149,191-231、12-acceptance-scenarios.md:162-192,529-537、09-interface-and-artifacts.md:219-227,315-326、08-maps.md:103-109、detailed-design/sequence/README.md:86-108 が根拠。変更なしは検証・評価合格後に完了でき、変更ありは各提出先への統合が必要。基準ブランチのマップ更新と監査保存は完了条件から独立する。
- 報告（未検証）: 【通常受領の制約】Control Plane crates/awop-control-plane/src/task_submission.rs:106-153,182-244,380-415 は複数の提出先を検査し、同一トランザクションで保存する構造。ただし Workflow src/web_receipt.rs:186-195 と src/runner_receipt.rs:148-160 は対象がちょうど1件の場合だけ受領する。Control Plane src/runner_task_candidates.rs:205-207,226-251 と Workflow src/runner_task_read.rs:110-114 も複数件では利用可能な対象を得られない。
- 報告（未検証）: 【発行・取得の制約】Workflow src/claim_reservation.rs:219-240,378-410 は予約と命令を各1件保存し、src/receipt_workflow_start.rs:192-199,242-251,265-292 は全実行範囲が同一リポジトリであることを要求する。src/task_command_claim.rs:69-72,202-225 と src/lease_store.rs:99-101,125-129 は HAVING count(*)=1 で複数件を除外する。Control Plane src/runner_task_command_claim.rs:135 がこの取得処理を呼ぶ。受領だけを変更しても2件目は実行できない。
- 報告（未検証）: 【発行側の推奨】Workflowを変更対象に加え、1つのClaim・Execution・Leaseに対してリポジトリ別の範囲、基準SHA、予約、Worktree、START命令と証跡を原子的に保存する。全対象の権限・競合・予約を検査し、命令ごとのrepositoryIdを保存済みtraceと照合する。src/finalizer_queue/continuation.rs:59-83 に既存の解決例がある。Control Plane prisma/migrations/00000000000001_awop_table_definitions/migration.sql:776-779 は操作IDと実行内sequenceを一意にする。src/task_submission.rs:283,391 と src/runner_task_receipt.rs:181-196 のsequence=0依存、Workflow src/lease_store.rs:165-171 の共有Task版、再開時の src/resume_persistence.rs:64 とControl Plane src/task_submission/resume.sql:66 も併せて確認する。
- 報告（未検証）: 【検証版の不一致】Workflow src/finalizer_queue.rs:118-123 はリポジトリ別に最新を選ぶ一方、src/verification_fence.rs:33-37 はTask全体の最新1件を選ぶ。Control Plane src/task_submission/verification.rs:147-156、Workflow src/finalizer_queue/manual.rs:91-93,147、recovery.rs:449 が後者に依存する。Control Plane src/browser_finalizer_read.rs:217-223、browser_finalizer_start.rs:178-231 も単一の最新記録を扱う。両方に変更があると先に検証した側が拒否され得るため、対象リポジトリと現実行を固定して照合する。
- 報告（未検証）: 【既存の完了処理】Workflow src/execution_result.rs:65-75、src/execution_result/implementation.rs:326-358 は同一実行の別リポジトリの検証開始を考慮済み。src/execution_result/snapshot.rs:251-329,352-400 で変更なしの証跡または変更ありの検証記録を保存する。src/integration_confirmation/completion.rs:93-170,287-330,408-448 は全対象の評価を集約し、変更した対象ごとに操作と統合を照合する。src/execution_result/done.rs:598-626 と done/reflection.rs:364-390 が未解決Gate・必須成果物を確認し、DONEと予約解放を確定する。この集約処理を再利用する。
- 報告（未検証）: 【審査記録の欠落】Control Plane src/task_submission.rs:484-508 は再選択で既存検証を失効させ、選択版を保存するが、再検証・再評価を起動していない。Workflow src/integration_confirmation/submission.rs:101-133 と Control Plane prisma/migrations/20261218040000_finalizer_submission/migration.sql:145-204 は検証発行時の選択と検証結果を固定する。Control Plane src/task_submission/verification.rs:175-208 が要求する TASK_WORKFLOW_SUBMISSION_REVIEW の生成箇所は、指定範囲では src/runner_finalizer_automatic_test/submission.rs:268-314 の試験用保存だけだった。C22 Summary:26-34 の未確認事項と一致する。
- 報告（未検証）: 【審査側の推奨】Control Planeの提出先変更からWorkflowの再検証・再評価に接続し、対象提出先との差分、承認範囲、競合を実際に確認した結果をサーバーで検査する。選択版、検証・評価結果ID、内容識別子、Verified Impact版を結び付けて審査記録を保存する。基準ブランチの影響証跡だけから審査済みとせず、確認できない間は手動・自動ともGit操作を停止する。
- 報告（未検証）: 【自動照会の分離】Runner crates/awop-runner/src/runtime/installed_finalizer/integration.rs:189-206,246-289,312-334 は照合の前後に再読込するが、transport/production.rs:675-720 は対話用 /tasks/submission を呼ぶ。Control Plane src/runner_submission.rs:78-98 はCLI許可を要求する。既存 /finalizer/submission も src/task_submission/verification.rs:335-347,408-423 でCLAIMED・未作成に限定され、Protocol schemas/runner/finalizer.schema.json:1076-1112 は手動指定と操作履歴を返せない。Protocol openapi/runner-finalizer.yaml:396付近に専用の読み取り操作を追加し、Control Plane src/runner_session.rs:112-115,280-283、runner_submission.rs:28-75、http.rs:213,268 と Runner transport/production.rs:675 に接続する。現端末・現セッション・復元世代・登録・権限・担当者・実行・リポジトリ・発行済み操作・選択版・検証版を照合し、同じRunnerの再接続を旧接続と区別する。
- 報告（未検証）: 【結果受信の欠落】Runner transport/production.rs:723-760 と Protocol openapi/runner-finalizer.yaml:467-485 は /finalizer/results を使うが、Control Plane src/runner_session.rs:93-134,214-287 に対応する登録が見当たらない。Workflow src/finalizer_queue/continuation.rs:507-539 と continuation/observation.rs:86-103 は既に照会命令とreviewSnapshotIdを発行する。Runner runtime/installed_finalizer/integration.rs:145-155 の結果操作IDとは生成方法が異なるため、発行記録と報告を明示的に対応付け、二重確定を防ぐ必要がある。
- 報告（未検証）: 【判定情報の欠落】Control Plane src/runner_task_liveness.rs:241-245 の既存メッセージ経路では、src/runner_integration_result.rs:138-184 が検査後も保存用summaryにoutcome・integrationConfirmed・待機理由を含めない。Workflow src/integration_result.rs:20-67,354-376 と src/integration_confirmation/completion.rs:517-560 はこれらを読み取るため、HTTP受理からWAITING・DONE判定につながらない。検査済みの判定情報を保存し、発行時のreviewSnapshotIdも現在の検証記録と照合する。通信不能・認証失敗・無効結果はREVIEWを維持し、追跡PRの正当な未確定結果だけをWAITINGにする。
- 報告（未検証）: 【試験不足】Control Plane src/runner_finalizer_automatic_test/submission.rs:390-420 はSTARTを直接挿入し、src/runner_safety_integration_test.rs:53-104,143-195,280-312 はWAITING・候補・実行状態を直接用意する。Runner runtime/installed_finalizer/ownership.rs:1706-1725,1802-1845 はHTTPを模擬している。専用PostgreSQLと実HTTPで、2件とも変更なし、片方だけ変更、両方変更して片方だけ統合、全件統合を通常受領から後続解放まで確認する必要がある。非基準提出先と元の提出先への再選択、証跡欠落時404、CLI許可なし・期限切れ、再接続と旧接続、権限失効、誤った版、応答消失・同時再送・同一ID異内容、監査だけの保存失敗も対象とする。

## Follow-up

- Control Planeのマージ後のローカル参照または対象srcツリーIDが必要です。3162d15bf4c1との一致はその時点で確認できます。
- C5の現行担当範囲にはWorkflow本体が含まれていません。通常の複数リポジトリ発行・取得、検証版照合、再検証と審査記録生成の所有先を正式な作業範囲に反映してください。
