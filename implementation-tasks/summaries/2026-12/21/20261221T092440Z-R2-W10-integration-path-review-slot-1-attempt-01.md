# R2-W10-integration-path-review 実行Summary

- Task: R2-W10-integration-path-review
- Worker: slot-1
- Attempt: 1f9efdbd-3f6e-4126-ad6a-fc680b0a311c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-21T09:24:40.487Z

## 実行結果

指定差分17ファイルと新規5ファイルを静的にレビューし、完了判定・結果受理・再送に関する欠陥を8件確認した。通常のマージ、照会命令の先行取得、旧受領の再選択に完了を妨げる経路がある。専用DB・実HTTPによる検証は担当範囲外のため未実施。

## 変更Path

- なし

## 検証

- git branch --show-current、git rev-parse HEAD、git diff --stat f022a277b38f、git ls-files --others --exclude-standard（指定範囲）: phase-2/r2-w10、HEAD f022a277b38f。追跡済み差分17件と未追跡5件を確認した。
- 参照先のgit rev-parse HEAD、Cargo.toml・Cargo.lockの固定版照合: Protocol 72150786c891、Workflow 776c5be931d7、Runner 54dfa203517cを確認した。
- 指定Ticket・要件・設計・Summary、ProtocolのOpenAPI・公開検査関数・適合例、Runner送信処理の静的照合: AWOP-17-14-C5の受け入れ条件、AC-13・14・37を基準に、作成前照会、作成後照会、結果送信、再接続、手動候補を比較した。
- Control Planeの差分・新規ファイル・呼び出し元、Workflowの永続化処理、Migration、試験コードの静的照合: 端末認証、CLI許可の分離、選択版と検証命令、再評価、監査の保存点、複数対象の完了集約と予約解放を確認した。指定のtests/integration_confirmation.rsは存在せず、src/runner_safety_integration_test.rsなどの関連試験を参照した。ビルド・試験・DB操作・外部接続は行っていない。

## Findings

- 報告（未検証）: [P1] 通常のマージコミットを統合結果として受理できるようにする — crates/awop-control-plane/src/task_submission/integration/observation.rs:136-150。Runnerのrepository/system_worktree/finalizer/remote.rs:257-295はPRのmerge_commit_shaを送信し、同integration.rs:103-108は親が2つならMERGEとする。新処理は作成時のcommitShaを照合先に残したまま、この別SHAをrunner_confirmedへ渡す。固定Workflowのintegration_evidence.rs:569-574とintegration_confirmation/completion.rs:656-657はSHAの相違をSQUASH・CHERRY_PICKだけに許すため、内容・到達性が一致しても拒否される。FAST_FORWARDも同integration_evidence.rs:557-560の許容値にない。AC-14の通常統合が完了せず、後続が停止する。fixture.rs:128-130の成功例はSQUASHに固定されている。
- 報告（未検証）: [P1] 先に取得された統合確認命令と自動報告を照合できるようにする — crates/awop-control-plane/src/task_submission/integration/observation.rs:48-73。Workflowのfinalizer_queue/continuation.rs:539がPR作成後に確認命令を追加し、task_command_claim.rs:242-253は通常の取得でSENTにする。新処理はPENDINGとSENTを検索するが、SENTを必ず拒否する。通常取得後に処理が中断し、Runnerの自動照会が先に成功すると、同じ対象・検証版の報告も409になる。再取得してもSENTのままで、旧経路の回答がない限り自動報告から完了できない。発行済み命令と一致する場合の受理と、後着結果の重複排除を同じ取引で扱う必要がある。
- 報告（未検証）: [P1] 取得期限が切れたGit操作の成功通知を再照合できるようにする — crates/awop-control-plane/src/runner_finalizer_queue.rs:187-195,242-247。初回の成功通知に作成前照会を再利用したため、task_submission/verification.rs:360の取得期限が結果受理にも適用される。Workflowのfinalizer_queue.rs:22で期限は30秒。Git処理や通信遅延で期限を超えると、同じ本人・実行・操作で実際にPR作成が成功してもREJECTEDになる。Protocolのspec/rules/runner-finalizer.md:50-55では未通知結果を次の取得より先に再送するため、再取得を待つ構成では復旧が止まる。既存試験は期限切れ後に先に再取得しているため、この順序を検証していない。
- 報告（未検証）: [P1] 旧受領の提出先再選択とDBの統合制約を一致させる — crates/awop-control-plane/src/task_submission/legacy.rs:337-343。変更後は確認済み旧受領で選択版2以降の再検証に合格すると後続処理を許す。一方、prisma/migrations/20261218050000_legacy_submission_confirmation/migration.sql:87-111のguard_legacy_integrationは基準ブランチかつ選択版1を要求する。単一対象の旧受領で提出先を変更すると、元のブランチへ戻した場合も確認命令の保存または統合Evidenceの保存が制約違反になる。C5の最新選択版による完了が成立しない。
- 報告（未検証）: [P1] 統合報告の操作IDと観測対象を独立に照合する — crates/awop-control-plane/src/task_submission/integration.rs:332-353。INTEGRATIONでは受信したoperationIdをそのまま検査用stateのoperationIdに使い、既存の3段階のIDとの一致だけを除外している。Runnerのruntime/installed_finalizer/integration.rs:145-155は復元世代・参照先・結果から操作IDを生成する。現在の実装では、別の観測IDに差し替えた初回報告も対応する発行記録との一致を確認せず受理できる。特にFAILEDはProtocolのtask_finalizer.rs:321-322で参照先を検査しないため、手動候補Aの照会直後に候補Bへ変更されると、Aの遅延失敗をBの失敗として記録できる。C5:41-45とProtocolのspec/rules/runner-finalizer.md:294-312に反する。
- 報告（未検証）: [P1] Workflowが生成した実装Task IDで統合確認を通す — crates/awop-control-plane/src/task_submission/integration/observation.rs:143-150。Exploreから実装Taskを生成する際、固定Workflowのexecution_result/done.rs:196-202はID省略時にevidence_id("implementation-task", ...)を使う。新処理が呼ぶintegration_evidence.rs:455-462のrunner_confirmedはこの生成IDをsafe_idで拒否する。同ファイル689-704行の既存試験もこの拒否を明示している。保存済みTaskと照合済みのIDを扱える検査経路に接続しないと、正しい統合結果でも409となる。
- 報告（未検証）: [P2] 変更前に保存された統合結果の同一再送を維持する — crates/awop-control-plane/src/runner_integration_result.rs:138-140,159-167。新しいsafe_summaryにはobservationが追加されたが、固定Workflowのintegration_result.rs:296-306は保存済みJSON全体の一致を要求する。更新前に同じ結果を保存し応答を失った場合、更新後に同じ本文を再送しても旧行にobservationがないため拒否される。旧形式についても保存済みダイジェストと操作・命令の一致を確認した上で、重複受理できる移行処理が必要。
- 報告（未検証）: [P2] Protocolで有効な未確定結果を保存できるようにする — crates/awop-control-plane/src/task_submission/integration/observation.rs:155-167,209-214。Protocolのconformance/v1/task-finalizer.json:258はINTEGRATION、FAILED、NOT_CONFIRMEDを有効な独立記録としている。新処理の理由コード一覧にはNOT_CONFIRMEDがなく、認証・対象・検証版が一致しても409を返し、結果も監査も保存しない。公開契約の失敗記録と、WAITINGへ移してよい確定的な観測の判定を分離する必要がある。

## Follow-up

- Coordinatorの専用DB・実HTTP検証に、実際のMERGEとFAST_FORWARD、確認命令取得直後の中断、30秒超のGit成功通知、旧受領の選択版2以降、候補差し替え直後の遅延失敗、旧形式保存後の再送を含める。
- 通常の2リポジトリ経路で片方の統合後にそのRepository Bindingを失効させ、もう片方の結果受理時の完了可否を確認する。新しいintegration.sql:31-35は報告対象の連携だけを照合し、Workflowのintegration_confirmation/completion.rs:176-208,219-264では全対象の連携再確認を確認できなかった。失効処理が別途実行を無効化する場合の挙動は未検証。
- 通常のv2 deliveryからCommit・Push・DRAFT_PRそれぞれの監査がTaskから追跡できることを確認する。指定Runnerのtransport/production.rs:747-784では新しいresults経路への送信は統合確認に限定され、Control Planeの既存git-operation-reportが各段階で別途送信されるかは指定読取範囲から確定できなかった。
