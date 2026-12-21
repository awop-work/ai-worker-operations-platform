# R2-W10-integration-scope 実行Summary

- Task: R2-W10-integration-scope
- Worker: slot-2
- Attempt: b0415f2d-e52b-420d-a249-6f73cf646d74
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-20T19:11:04.649Z

## 実行結果

前回2件のSummary原文を指定のGit blob IDと照合し、マージ済み5版で両受入条件の調査を完了した。通常の2リポジトリ受領・発行、非基準提出先の再検証と審査記録生成、作成済みPRの自動照会から結果確定までに未接続箇所がある。既存の完了集約は再利用できる。C5の担当範囲にWorkflow本体と関連するControl Planeの処理を追加する必要がある。

## 変更Path

- なし

## 検証

- 前回Summary原文2件の直接読取・Git blob ID算出・比較: attempt-01は75f3ed564775、attempt-02は531fb42fbfe9と一致。初回のマージ後版未確認は2回目の調査で解消され、2回目の原文比較未完は今回解消した。主要な指摘に矛盾なし。
- git diff --name-only 9ed0932e5136 d32eb673d141 -- crates/awop-control-plane/src crates/awop-control-plane/tests prisma/migrations: 変更はsrc/browser_invites.rsとtests/support/invite_delivery.rsのみ。調査対象経路に差分なし。
- git show・git grepによる指定版の要件、実装、SQL、試験の静的照合: spec ff9d767bb20c、Control Plane d32eb673d141、Workflow ad5c80e1e3ad、Runner e28c7b53cf09、Protocol ef78f92d3a12を確認。編集、実装実行、テスト、ビルド、DB接続、外部通信は行っていない。

## Findings

- 報告（未検証）: 【要件】spec implementation-tasks/17-phase-2/tickets/AWOP-17-14-C5.md:43-66、requirements/04-workflow.md:137-149,191-231、12-acceptance-scenarios.md:182-196,529-537。変更なしは検証・評価合格、変更ありは各提出先で検証済み内容の統合確認が必要。基準外への統合では基準マップを更新せず、マップ更新や監査だけの失敗は完了を妨げない（08-maps.md:103-109、09-interface-and-artifacts.md:315-319）。
- 報告（未検証）: 【受領】Control Plane crates/awop-control-plane/src/task_submission.rs:106-120,182-244,380-415は提出先を複数保存できるが、保存前に呼ぶWorkflow src/web_receipt.rs:186-195、runner_receipt.rs:148-160,446-483が対象を1件に限定する。Control Plane src/runner_task_candidates.rs:205-207,233-251とWorkflow src/runner_task_read.rs:110-114も複数対象を候補から除外する。
- 報告（未検証）: 【発行・取得】Workflow src/claim_reservation.rs:219-240,378-410は予約・命令を各1件保存し、receipt_workflow_start.rs:192-199,242-287は全範囲が同じリポジトリであることを要求する。task_command_claim.rs:69-72,202-225、lease_store.rs:99-101,125-129もHAVING count(*)=1で除外する。先行結果のVERIFYING遷移で共有Task版が進むため、後続STARTが旧版として拒否される可能性もある（execution_result/implementation.rs:356-369、lease_store.rs:165-169）。
- 報告（未検証）: 【発行側の提案】WorkflowでClaim・Lease・Executionを共有し、全対象の権限、Binding、基準SHA、承認範囲、競合を検査して、対象別の予約・Worktree・START・命令証跡を一括保存する。取得時は保存済みtraceと予約から対象を確定する。Control Plane src/task_submission.rs:283,391のsequence=0による受領識別とprisma/migrations/00000000000001_awop_table_definitions/migration.sql:776-779の操作ID・実行内sequenceの一意性を維持する。
- 報告（未検証）: 【検証版と完了】Workflow src/finalizer_queue.rs:118-126は対象別に最新を選ぶが、verification_fence.rs:33-40とfinalizer_queue/manual.rs:90-97はTask全体の最新1件を選ぶ。Control Plane src/task_submission/verification.rs:147-156も前者の制約を受けるため、現実行・対象別の照合に揃える。Workflow src/integration_confirmation/completion.rs:93-170,287-337,408-451は全対象を集約し、変更なしの専用証跡と変更ありの操作・統合を区別済み。execution_result/done.rs:590-626で未解決Gateと必須成果物を確認し、DONEと予約解放を確定する。
- 報告（未検証）: 【審査記録】Control Plane src/task_submission.rs:484-508は再選択で既存Snapshotを失効させるが、再検証を発行しない。Workflow src/integration_confirmation/submission.rs:46-73,101-134は選択版と検証発行時の選択を保存する。Control Plane src/task_submission/verification.rs:175-208が基準外または選択版1以外で要求するTASK_WORKFLOW_SUBMISSION_REVIEWの生成は、指定範囲ではsrc/runner_finalizer_automatic_test/submission.rs:268-314のみ。specのC22 Summary 20261220T041656Z-slot-1-attempt-03.md:26-34でも合成証跡の使用を明記している。
- 報告（未検証）: 【審査側の提案】Control Planeの再選択からWorkflowの再検証・再評価を起動する。初回の基準外選択と元の提出先への再選択も含め、実際の差分・承認範囲・競合を確認し、Workflow src/execution_result.rs:419-440の評価確定経路で選択版、検証・評価結果ID、内容ID、Verified Impact版を結んだサーバー審査記録を保存する。証跡不足なら手動・自動ともGit操作を止める。審査入力を供給するRunner側の具体的な実装先は指定範囲では未確定。
- 報告（未検証）: 【自動照会】Runner crates/awop-runner/src/runtime/installed_finalizer/integration.rs:246-289,312-334は観測前後に再照合するが、transport/production.rs:675-720は対話用/tasks/submissionを呼び、Control Plane src/runner_submission.rs:78-98がCLI許可を要求する。作成前の/finalizer/submissionはsrc/task_submission/verification.rs:343-355,416-424でCLAIMED・NOT_CREATEDに限定され、Protocol schemas/runner/finalizer.schema.json:1076-1112も手動候補と操作履歴を返せない。
- 報告（未検証）: 【自動照会の提案】Protocol openapi/runner-finalizer.yaml:396-467付近に作成後専用の読み取り操作を定義し、Control Plane src/runner_session.rs:112-130,280-283、http.rs:213,268、runner_submission.rs:28-75、Runner transport/finalizer.rs:27とproduction.rs:675-720に接続する。端末、現接続、復元世代、登録・連携・権限、受領者と担当者、Runner、実行、対象、発行済み操作、最新選択・検証版を照合し、該当PR、本人指定候補、関連操作だけを返す。既存CLI認可と作成前条件は維持する。
- 報告（未検証）: 【結果受理】Runner transport/production.rs:723-760とProtocol openapi/runner-finalizer.yaml:467-485の/finalizer/resultsに対応する登録がControl Plane src/runner_session.rs:127-130,233-236にない。Workflow src/finalizer_queue/continuation/observation.rs:86-103の発行操作IDとRunner integration.rs:136-154の観測結果IDは生成規則が異なる。発行済み命令、reviewSnapshotId、結果IDを対応付けて再送を判定する必要がある。
- 報告（未検証）: 【判定値】既存/messages経路のControl Plane src/runner_integration_result.rs:138-185は検査済みの判定を保存用summaryへ渡していない。Workflow src/integration_result.rs:20-67,354-376、integration_confirmation/completion.rs:517-560はその値を読む。特にWAITINGは厳密に5項目を要求するため、既存summaryへの項目追加だけでは成立しない。再送照合用digestを維持しつつ判定部分の保存・読取形式を揃え、通信不能・認証失敗・無効結果はREVIEW、追跡PRの正当な未確定結果だけをWAITING、全対象成立時のみDONEとする。
- 報告（未検証）: 【試験不足】Control Plane src/runner_finalizer_automatic_test/submission.rs:268-314,390-420は審査証跡とSTARTを直接準備し、runner_safety_integration_test.rs:53-96,143-152,251-316はWAITINGと最終候補を直接保存する。Runner runtime/installed_finalizer/ownership.rs:1695-1725はHTTPを模擬する。専用PostgreSQL・実HTTP・ローカルGitリモート・模擬GitHub CLIで、通常受領から両方変更なし、片方変更、両方変更で片方未統合、全件統合と後続解放、結果順序逆転、片方の予約失敗を確認する必要がある。
- 報告（未検証）: 【追加試験】基準外・再選択・元の提出先への復帰、証跡欠落時404、Web受領でCLI許可なし・期限切れ、同一Runner再接続と旧接続拒否、別人・別実行・権限失効・旧版拒否、手動確認の稼働中と停止後、応答消失・同時再送・同一ID異内容、監査だけの失敗をHTTP応答とDBの双方で確認する。対話用照会と変更の認可拒否も維持する。

## Follow-up

- spec AWOP-17-14-C5.md:20-29の担当範囲にはWorkflow本体が含まれない。複数対象の発行・取得、対象別Snapshot照合、再検証と審査記録生成、結果判定形式の整合を担当チケットに反映し、Control Planeの候補処理とWorkflow固定版更新を合わせて扱う。
