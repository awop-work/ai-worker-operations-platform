# AWOP-17-R2-W12-structure 実行Summary

- Task: AWOP-17-R2-W12-structure
- Worker: slot-1
- Attempt: d4935400-0dca-4801-828f-a3859102ef77
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-22T08:21:50.780Z

## 実行結果

R2-W12の8件を指定範囲で構造レビューし、修正が必要な問題を5件確認した。未確認の解消に使う根拠、再調査失敗後の遷移、Issue終了と報告移動の整合、失権後の終了予約に関する問題が残る。改善解析の契約、復旧設定・手順、管理ホストの経路には、調査範囲で追加の具体的な違反を認めなかった。後続のControl Planeへの依存固定と実行結合は判定対象から除外した。ファイル変更、試験実行、外部接続は行っていない。

## 変更Path

- なし

## 検証

- 各対象リポジトリのAGENTS.md、指定ディレクトリの追加指示、対象8件の正式Ticket、implementation-tasks/EXECUTION_ORDER.md:606-624、detailed-design/architecture/system-architecture.md:45-92、wave-review.mdを閲覧: 8件の責務と受入条件を確認。AWOP-17-10-C17とAWOP-17-14-C36は後続工程。WorkflowからProtocolへの参照は既定の依存方向に一致する。
- 指定された7リポジトリの対象パスに限定して git --no-optional-locks diff --numstat HEAD -- および git --no-optional-locks ls-files --others --exclude-standard -- を実施し、差分と未追跡ファイルを閲覧: Workflowの検査・再調査処理と試験、Control PlaneのIssue連携と移行SQL・試験、Opsの環境別設定を未追跡分も含めて確認。WorkflowのCargo.lockは直接参照とRepository Map経由で異なるProtocol固定版を保持する。対象差分から新たな循環依存は確認されなかった。
- AWOP-17-10-C15とrequirements/04-workflow.md:145-151、requirements/12-acceptance-scenarios.md:369-373をawop-workflow/src/workflow_evaluation.rs、execution_result.rs、execution_result/{correction,investigation,replan,revalidation}.rs、runner_lease_command.rs、tests/support/investigation.rsと照合: 未達優先の評価、未解決項目の引き継ぎ、再調査予約、修正上限と待機を確認。再調査がFAILEDの場合は、上限未満で通常のVALIDATION_REPLANを予約する。新しい根拠の判断は検査行の要約または状態の差に依存する。
- AWOP-17-10-C16とdetailed-design/sequence/README.md:314-318をawop-runner/crates/awop-runner/src/runtime/{repair_handoff,lease_checkpoint,stage_execution,result}.rs、src/workflow/{coordinator,result,stages,validation}.rs、tests/stages/repair.rsと照合: ローカル履歴とサーバー確定履歴の照合、権限確認、両CLIの模擬再開試験を確認。通常の検査経路は結果を定型要約にする。追加観測の成功試験では模擬ホストが独自の要約を与える。再調査の直後にRunnerが受け付ける後続工程は成功時のEVALUATIONに限られる。
- AWOP-17-14-C34/C35とrequirements/04-workflow.md:153-159、detailed-design/sequence/README.md:103-106をRunnerのvalidation.rs、submission.rs、installed_finalizer/ownership.rs、Workflowのexecution_result/checks.rs、snapshot.rs、workflow_validation.rs、verification_fence.rsおよび関連試験と照合: 依存グラフ、入力、版、期限、元の実検査、再利用連鎖、再選択、失効、Snapshotの再照合を確認。Runnerは元の要約をコピーするが、Workflowは再利用元の要約との一致を要求せず、未確認解消の判定から再利用行を除外していない。
- AWOP-17-18-C14とrequirements/15-improvement-proposals.md:57-65、AC-32をawop-protocolの両API、Rust規則、Schema、OpenAPI、生成型・validatorの該当箇所、conformance/v1/{improvement,task-validation}.json、tests/error-api.types.tsと照合: 独立した観測はEXECUTEDに限定され、元の評価IDと条件本文を照合する。4指標の件数・比率、分母0のnull、計測値0、旧応答と集計前の区別を確認。保存済みの元評価との独立性判定や実集計は今回の契約変更の対象外。生成と適合試験は再実行していない。
- AWOP-17-19-C9とrequirements/16-awop-feedback.md:83-107、detailed-design/api/README.md:502-518、detailed-design/database/README.md:536-555をControl Planeのadmin_auth.rs、main.rs、platform_improvements.rs、platform_issues.rs、platform_issues/connection.rs、移行SQLおよび関連試験と照合: 専用接続、送信前の承認済み文面照合、固定宛先、AIへの3項目、優先度判定失敗時の処理、操作台帳、管理者の再認可、終了確認後のDB確定を確認。報告移動後の終了記録の一意制約と、未送信のまま失権した終了予約に復旧できない経路がある。
- awop-ops/deployment/production/Caddyfile、tools/awop-ops/tests/admin_hosts.rs、awop-web/src/app/admin/inquiries/{feedback-api,use-board}.ts、tests/admin-inquiries/interaction.integration.test.tsxを管理用HTTPの登録経路と照合: 管理専用ホストの採用・見送りPOSTと操作ID付きGETが一致。画面は応答消失時に照会へ移り、操作ID、提案、版、紐付けとIssueを照合してから成功表示する。実ブラウザや配布環境での通信は未確認。
- AWOP-17-20-C6/C7、requirements/10-deployment-and-quality.md:73-79、requirements/11-release-plan.md:53、requirements/13-decisions.md:97,198、basic-design/08-operations.md:43-45、detailed-design/infrastructure/README.md:161-166を環境別recovery.json、awop-ops/tools/awop-ops/src/recovery.rs、operations/backup/control-plane-recovery.md、operations/recovery/rollback-recovery-decision.mdと照合: 本番12時間周期とStaging手動処理、環境別参照先、隔離先と世代の一致、現行台帳不明時の停止を確認。手順は削除後の除外、存続分の読取り、旧実行拒否、再認証、再開判断とRPO記録を含む。設定検査は参照名と入力証跡を扱い、実資源の分離・復元を証明するものではない。

### 受け入れ条件ごとの報告（最終判断前）

- 条件 1  met  検証 [1,2,3,4,5,6,7,8,9]  8件の責務、依存方向、状態の所有者、外部副作用、認可と信頼境界を横断確認した。不要な機能切替や循環依存の具体的な違反は確認していない。
- 条件 2  met  検証 [3,4,5,6,7,8,9]  各対象の正常・失敗経路を関連試験の記述と照合した。模擬ホストと通常経路の相違、再調査失敗時の遷移不一致、Issue終了の復旧不能条件を確認した。
- 条件 3  met  検証 [1,2,3,4,5,6,7,8,9]  具体的な5件について該当行、要件、成立条件、影響、修正担当範囲を記載した。静的レビューに限定し、後続チケットの結合、実運用、実サービス、試験再実行は判定に含めていない。

## Findings

- 報告（未検証）: 高・AWOP-17-10-C15／17-14-C35。awop-workflow/src/execution_result/checks.rs:350-408、src/workflow_validation.rs:107-117、src/workflow_evaluation.rs:212-258。再利用元の実検査が有効でも、REUSED行のsummaryを元の合格と違う内容にして返すと、Workflowはその差を新しい根拠に数える。未達と未確認が混在した後、未達だけを修正し、再利用行の変更後の要約と今回の検証結果IDを引用すれば、未確認の条件を実検査なしで解消できる。requirements/04-workflow.md:149-159、AC-26の保存結果の再確認に反する。Workflow側で再利用行を追加観測から除外し、元の記録と矛盾する要約を受理しないこと。通常のRunnerは元の要約をコピーするため、不整合な報告を受けた場合の問題である。
- 報告（未検証）: 高・AWOP-17-10-C16。awop-runner/crates/awop-runner/src/runtime/stage_execution.rs:1071-1093、src/runtime/repair_handoff.rs:282-300,1253-1263、src/workflow/validation.rs:365-386。通常の検査経路は実行結果から終了コードだけを使い、検査行の要約を成功・失敗の定型文にする。初回の検査が合格し、未確認事項を再調査して新しい実測内容を得ても、再び合格なら全行が同じ状態・要約となり、追加根拠なしで停止する。tests/stages/repair.rs:452-461,2045-2079の成功例は模擬ホストが具体的な要約を直接作るため、この経路を検出できない。C16の28-30行、AC-26の再評価に対し、Runnerの通常経路で許可済みの観測事実を安全に保持し、同じ成否でも追加根拠の有無を区別できるようにする。
- 報告（未検証）: 高・AWOP-17-10-C15／C16。awop-workflow/src/execution_result.rs:442-451,460-471,534-560、src/execution_result/correction.rs:131-137とawop-runner/crates/awop-runner/src/runtime/repair_handoff.rs:887-898,1176-1183。初回合格後の追加調査で検査がFAILEDに変わると、Workflowは新しい観測ありと扱い、修正上限未満ならSUPERVISIONのVALIDATION_REPLANを発行する。Runnerは再調査の直後にPASSEDかつEVALUATIONのみを許可するため、その命令を受理できず、待機にも再計画にも進めない。detailed-design/sequence/README.md:314-318の未達を修正対象に残す経路が成立しない。両リポジトリで失敗時の遷移を揃え、追加調査自体では修正回数を増やさないこと。
- 報告（未検証）: 高・AWOP-17-19-C9。awop-control-plane/crates/awop-control-plane/src/platform_improvements.rs:195-229、src/platform_issues.rs:474-487、prisma/migrations/20261222050000_platform_issues/migration.sql:69-73。提案Aの見送り確定後、その報告を提案Bへ移動できる。Bも見送ると、GitHubの終了確認後に同じinquiry_idで終了記録を挿入し、主キー衝突で判断の確定が失敗する。再照会でも同じ挿入が失敗し、Bは確認中のまま残る。requirements/16-awop-feedback.md:85-89,105-107およびAC-33に対し、Control Plane側で既存の終了履歴を保持したまま移動後の見送りを確定できるよう、移動と終了記録の扱いを統一する。
- 報告（未検証）: 高・AWOP-17-19-C9。awop-control-plane/crates/awop-control-plane/src/platform_improvements.rs:87-102,119-149、src/platform_issues.rs:388-437、prisma/migrations/20261222050000_platform_issues/migration.sql:4-13,49-67。CLOSE予約のコミット後、送信前に操作した管理者の登録が解除された場合、外部照会で未実行が確認できても再認可で拒否される。予約とclosing=trueは残り、別の管理者による新規判断は既存操作との競合で拒否され、移動や追加も止まる。予約時点の復元世代が変わった場合にも同じ停止が起こる。detailed-design/database/README.md:551-553、C9の39-40行に対し、Control Plane側で未実行を確定できた失効予約の終了処理を設け、監査記録を保ちながら現管理者が再判断できるようにする。外部結果が不明な間は引き続き停止する。

## Follow-up

- Coordinatorへ、5件の指摘を該当するWorkflow・Runner・Control Planeの修正範囲に分けて受入判断へ反映することを推奨する。いずれも今回の差分に由来する挙動の問題であり、後続の依存固定や実行結合の未実施とは区別する。
