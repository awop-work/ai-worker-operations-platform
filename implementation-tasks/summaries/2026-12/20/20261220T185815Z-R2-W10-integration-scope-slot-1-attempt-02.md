# R2-W10-integration-scope 実行Summary

- Task: R2-W10-integration-scope
- Worker: slot-1
- Attempt: 4609093c-2681-41e3-8e0c-ea8b7dd68e12
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-20T18:58:15.335Z

## 実行結果

指定のマージ済み5版で前回の主要3指摘を再確認した。2リポジトリの通常受領・発行、別提出先の再検証と審査証跡生成、作成済みPRの自動照会はいずれも未接続。加えて、Runnerの結果送信先がControl Planeに未登録で、既存の結果受理経路も完了判定に必要な値を保存していない。前回Summary原文が指定specコミットに存在しないため、前回との比較は契約記載の要点とC22 Summaryに限定した。

## 変更Path

- なし

## 検証

- git diff --name-only 9ed0932e5136 d32eb673d141 -- crates/awop-control-plane/src crates/awop-control-plane/tests prisma/migrations: 変更はsrc/browser_invites.rsとtests/support/invite_delivery.rsのみ。今回の対象経路に差分なし。
- git show / git grep による指定コミットの静的照合: Control Plane d32eb673d141、Workflow ad5c80e1e3ad、Runner e28c7b53cf09、Protocol ef78f92d3a12、spec ff9d767bb20cを確認。実装、試験、ビルド、DB接続、外部通信は行っていない。
- git show ff9d767bb20c:implementation-tasks/summaries/2026-12/20/20261220T171706Z-R2-W10-integration-scope-slot-2-attempt-01.md: 指定コミットに未収録。作業ツリーは参照していない。

## Findings

- 報告（未検証）: 要件。spec implementation-tasks/17-phase-2/tickets/AWOP-17-14-C5.md:43-60,64-66、requirements/04-workflow.md:137-147,203-231、12-acceptance-scenarios.md:182-196,529-535では、最新の選択版に対応する検証・評価と全対象の根拠が完了条件。別提出先への統合では基準ブランチのマップを更新せず、マップ更新や監査だけの失敗はDONEを妨げない（08-maps.md:103-109、09-interface-and-artifacts.md:315-319）。
- 報告（未検証）: 確認事実・受領。Control Plane crates/awop-control-plane/src/task_submission.rs:106-120,184-244,380-415は複数の選択を保存できる形だが、先に呼ぶWorkflow src/web_receipt.rs:186-195,240-243とsrc/runner_receipt.rs:152-160,446-483が単一対象を要求する。候補表示もControl Plane src/runner_task_candidates.rs:206,233-251で複数対象を除外する。通常受領から2件目の発行には到達しない。
- 報告（未検証）: 確認事実・発行と取得。Workflow src/claim_reservation.rs:184-241,360-410は1回の受領で予約と命令を各1件保存し、src/receipt_workflow_start.rs:184-200,242-287は全実行範囲が同一リポジトリであることを要求する。src/task_command_claim.rs:69-72,219-225とsrc/lease_store.rs:99-101,125-129にも単一対象条件がある。さらに先行結果がVERIFYINGへ進めるとTask版が上がるため、後続STARTの取得時に旧版で拒否される可能性がある（src/execution_result/implementation.rs:356-369、src/lease_store.rs:165-169）。
- 報告（未検証）: 変更提案・Workflow。1回の受領でClaim、Lease、Executionを共有し、全対象の権限・Binding・基準SHA・承認範囲・競合を検査して対象別の予約、Worktree、START、命令証跡を同一トランザクションで保存する。取得時は発行済みtraceと予約から対象を確定する（src/runner_lease_command.rs:400-445、src/finalizer_queue/continuation.rs:58-105）。Control Plane src/task_submission.rs:271-283,382-395のsequence=0による受領識別と、prisma/migrations/00000000000001_awop_table_definitions/migration.sql:776-779の操作ID・実行内sequence一意性を維持する。
- 報告（未検証）: 確認事実・完了判定。Workflow src/execution_result.rs:66-75は別対象の検証開始後の実装結果を許容し、src/execution_result/snapshot.rs:251-331,352-399とsrc/integration_confirmation/completion.rs:93-170,287-337,365-468は全対象の評価を集約する。変更なしは専用証跡、変更ありは対象別Snapshot、選択版、必要なGit操作と統合証跡を照合する。全件成立後にsrc/execution_result/done.rs:590-626でDONE、done/reflection.rs:370-392で予約等を解放し、src/runner_receipt.rs:252-278で後続の依存を確認する。一方、src/verification_fence.rs:33-37とsrc/finalizer_queue/manual.rs:90-94はTask全体の最新1件を選ぶ。src/finalizer_queue.rs:118-123と同じ対象別判定に揃える必要がある。
- 報告（未検証）: 確認事実・再選択。Control Plane src/task_submission.rs:484-508は対象のSnapshotを失効させ選択版を保存するが、再検証を発行しない。Workflow src/integration_confirmation/submission.rs:46-73,101-135は選択の更新とVALIDATE発行時の固定を行う。Control Plane prisma/migrations/20261218040000_finalizer_submission/migration.sql:153-204も選択と検証の対応を記録する。いずれも提出先の差分・承認範囲・競合の独立審査を生成しない。
- 報告（未検証）: 確認事実・審査証跡。Control Plane src/task_submission/verification.rs:147-207は基準外または選択版が1以外なら、選択内容、検証・評価結果ID、内容ID、影響版、審査3条件が一致するTASK_WORKFLOW_SUBMISSION_REVIEWを要求する。指定範囲で保存するのはsrc/runner_finalizer_automatic_test/submission.rs:268-314のみ。src/task_submission/receipt_test.rs:393-417も再選択後の検証失効まで。C22 Summary:26-34の未確認事項と一致する。
- 報告（未検証）: 変更提案・審査。Control Planeの再選択処理からWorkflowの再検証・評価を起動し、初回の基準外選択にも同じ審査を適用する。Workflow src/execution_result.rs:419-440とsrc/execution_result/snapshot/impact_review.rs:10-104の評価確定経路で、実際の差分・範囲・競合確認に基づく審査証跡を保存する。旧提出先へ戻した場合も再検証し、証跡不足ならGit操作を停止する。審査入力を供給するRunner側の具体的な実装先は指定範囲では未確定。
- 報告（未検証）: 確認事実・自動照会。Runner crates/awop-runner/src/runtime/installed_finalizer/integration.rs:189-206,246-288,312-334は通知済みPRを観測前後に照合するが、transport/production.rs:675-720は対話用/api/runner/v1/tasks/submissionを呼ぶ。Control Plane src/runner_submission.rs:78-127は有効なCLI許可を要求する。既存の作成前照会もsrc/task_submission/verification.rs:343-355,416-424でCLAIMEDかつNOT_CREATEDに限定され、Protocol schemas/runner/finalizer.schema.json:1076-1106では手動候補なし・操作履歴0件に制限される。
- 報告（未検証）: 変更提案・自動照会。Protocol openapi/runner-finalizer.yaml:396-467と対応schemaに作成後専用の読み取り操作を追加し、Control Plane src/runner_session.rs:112-130,280-283、src/http.rs:213,268、src/runner_submission.rs:28-75に接続する。端末、現接続、復元世代、所属・権限、受領者と担当者、Binding、実行、対象、保存済みPR操作、最新選択・検証版を照合し、該当PR、本人指定候補、関連操作のみ返す。Runner transport/finalizer.rs:27とtransport/production.rs:675-720を切り替え、対話用と作成前の制約を維持する。
- 報告（未検証）: 追加確認・結果受理。Runner transport/production.rs:723-760はProtocol openapi/runner-finalizer.yaml:467-485の/finalizer/resultsへ送信するが、Control Plane src/runner_session.rs:127-130,233-236に対応ルートがない。既存の/messagesはsrc/runner_task_liveness.rs:241-270から別形式を処理する。Workflow src/finalizer_queue/continuation/observation.rs:86-103,125-134の発行済み操作とRunner integration.rs:136-154の観測結果IDは生成規則も異なる。保存済み命令と結果の対応を検証する受理処理が必要。
- 報告（未検証）: 追加確認・判定値の欠落。Control Plane src/runner_integration_result.rs:138-155,168-185は確認結果を検査しても保存用summaryへoutcome、integrationConfirmed、reasonsを渡さない。Workflow src/integration_result.rs:20-65,354-376とsrc/integration_confirmation/completion.rs:517-560は保存済みの値を必要とする。検査済み判定値を引き渡し、通信不能・認証失敗はREVIEW、有効な追跡PRの確認不能はWAITING、全対象の確認成立時のみDONEとする。
- 報告（未検証）: 試験不足。Control Plane src/runner_safety_integration_test.rs:53-96,128-195,251-281,304-316は欠落時404と再送を検査するが、最後の候補を直接保存する。src/runner_finalizer_automatic_test.rs:465-488は命令とWAITINGをDBで準備し、Runner runtime/installed_finalizer/ownership.rs:1695-1725は照会と報告を模擬する。通常受領から実HTTP・専用PostgreSQL、ローカルGitリモート・模擬GitHub CLIで、両方変更なし、片方変更、両方変更で片方未統合、結果順序逆転、片方の予約失敗、全件成立後の後続解放を検証する必要がある。
- 報告（未検証）: 試験不足・認証と再送。Web受領でCLI許可なし、許可期限切れ、同一Runner再接続、旧接続・別人・別実行・権限失効・旧選択版拒否、基準外と再選択後の通常審査、手動確認の稼働中と停止後、応答消失・同時再送・同一ID異内容・監査だけの失敗をHTTP応答とDBの双方で確認する。既存の対話用照会・変更は許可なしで拒否し続ける。

## Follow-up

- C5の現行Write Scope（spec AWOP-17-14-C5.md:20-29）にはWorkflow本体が含まれない。複数対象の発行・取得、対象別Snapshot判定、再検証と審査証跡生成の所有先を正式Ticketに反映し、Control Planeの固定版更新と結合する。
- 前回報告との原文単位の比較が必要な場合は、指定Summaryを収録したマージ済みspecコミットまたは本文を提供してほしい。
