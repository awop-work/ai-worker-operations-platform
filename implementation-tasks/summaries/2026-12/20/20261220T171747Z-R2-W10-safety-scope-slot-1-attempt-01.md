# R2-W10-safety-scope 実行Summary

- Task: R2-W10-safety-scope
- Worker: slot-1
- Attempt: 77a86a90-533e-4fe1-ade6-150e32117bd0
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-20T17:17:47.057Z

## 実行結果

両チケットの通常経路とDB境界を静的調査した。AWOP-17-23-C1では30秒の待機遷移、再接続後の旧停止確認、工程失敗の再試行管理が不足している。AWOP-17-21-C2では解析の共通上限、通常経路への公平選択の接続、安全処理の受付から完了までの分離が課題となる。両件とも現行のWrite Scopeだけでは完結しない。先に停止・解放条件を確定し、その条件を使って受領・再開・解析の容量判定を統合することを推奨する。

## 変更Path

- なし

## 検証

- git rev-parse HEAD HEAD:crates/awop-control-plane/src: Control Plane c931e672fd63 のsrcは指定tree 3162d15bf4c1と一致。直前の4627d85との比較でも今回対象の処理・試験に差分なし。
- git -C ../awop-workflow rev-parse HEAD:src ad5c80e1e3ad:src 8f245df:src: 3参照ともsrc tree 1dbc1140efa2。統合前後のソースは一致。
- git -C ../ai-worker-operations-platform rev-parse HEAD: 指定版ff9d767bb20cと一致。両Ticket、指定要件・設計、AWOP-17-21-C1の計測記録を照合した。
- git diff --no-ext-diff --name-only および git ls-files --others --exclude-standard（指定範囲）: Control PlaneとWorkflowの調査範囲に作業ツリー差分・未追跡ファイルなし。契約に従い実装、テスト、ビルド、DB接続、外部通信は実施していない。

## Findings

- 報告（未検証）: 【参照表記】以下CPはawop-control-plane/crates/awop-control-plane/src、WFはawop-workflow/src、DBはawop-control-plane/prisma/migrationsを示す。要件の基準はrequirements/12-acceptance-scenarios.md:89-101,272-282,328-332,539-543。
- 報告（未検証）: 【23-C1 現状・時刻】CP/runner_task_liveness.rs:111-175,332-371は専用接続で認証し、通常HeartbeatはSession時刻を、Lease通知はWF/task_ingress.rs:44-65を経てLease期限とSession時刻を更新する。初期LeaseはWF/runner_receipt.rs:481、web_receipt.rs:282の60秒。CP/browser_availability.rs:75-88は30秒を含むBETWEEN、runner_task_candidates.rs:100は厳密な不等号で境界が異なる。最終Heartbeatから30秒でTaskをWAITINGにする常駐処理は確認できない。requirements/05-local-runner.md:100-106では30秒で担当・予約を保持して待機し、60秒の更新不能でRunnerが停止を開始し、さらに30秒以内に正常停止を試みる。端末側の実行は調査範囲外。
- 報告（未検証）: 【23-C1 現状・失効】CP/lease_expiry_worker.rs:42-81は失効候補を永続化してから操作単位で処理する。WF/lease_expiry.rs:77-129,133-172はLease ID・版・期限・Session・Generationを再検査し、task_state_store.rs:41-83でTaskとExecutionをWAITINGにする。LeaseはHELDのまま。30秒で先にWAITINGへ移すと現行のSTARTING/RUNNING限定の失効検索から外れるため、両期限の処理を独立させる必要がある。
- 報告（未検証）: 【23-C1 現状・停止と再接続】CP/runner_session.rs:432-482はRunnerをロックし旧CONNECTEDを閉じ、新Sessionを作成してPAUSEDにする。WF/stop_result.rs:151-175,342-373は旧Executionと同じSessionの送信済み指示に対する停止結果を保存する。stop_result/safety.rs:170-266,282-307が版を再検査してLeaseを解放し、任意のCheckpointを保存する。停止報告前に旧Sessionが閉じるとCP/runner_task_liveness.rs:144-160の認証を通れず、新Sessionから旧停止を確認する通常経路も見当たらない。旧通知を許可せず、新Sessionで旧実行に紐づく照合結果を受ける必要がある。
- 報告（未検証）: 【23-C1 現状・再開】CP/runner_task_receipt.rs:256-405はSERIALIZABLEで認証・Binding・権限・操作再送を確認。runner_task_resume.rs:36-168とWF/resume_persistence.rs:34-82,166-180,215-255,344-412は同一Runner、最新Execution、旧Lease解放、依存・Blocker、競合、実行枠を確認し、既存Claimと予約を使って新Lease・Execution・STARTを同時保存する。通常のRUNNER_OWNER再接続では一般の解除判定を省き、専用照合証明はFinalizerに限られる。WF/receipt_conflict_snapshot.rs:402-453の差分許容もreceipt_resume_provenance.rs:9-46では回答待ちに限定される。通常切断後の競合再判定も接続が必要。
- 報告（未検証）: 【23-C1 現状・取消】CP/cancel_repository.rs:13-38、WF/cancel_persistence.rs:194-241,333-355,391-425はCANCELING、旧実行無効化、安全Outbox保持、停止要求、Claim・Lease解放を同一取引で行う。予約はここでは解放しない。WF/cancel_outbox.rs:25-40,91-121は切断済みSession宛ての要求を保留する。availability_cleanup.rs:353-391は旧SessionのCONNECTEDとCANCELEDを要求し、新Sessionからの整理完了を確認できない。対象範囲内で通常のTask取消HTTPからcancel_taskへの呼出し、差異判定からCancel Review作成・安全時の予約解放までの一貫した接続も確認できない。remote_cancel_result/terminal.rs:111-166にはRemote確認後の解放がある。
- 報告（未検証）: 【23-C1 提案・保存】DB/00000000000001_awop_table_definitions/migration.sql:115-125,337-372,516-534,1482-1495の時刻・版・Checkpoint・一意制約を利用する。SessionをOFFLINEにする場合は再接続時にOFFLINEも閉じる必要がある。旧実行・Lease版・Generationと新Sessionを紐づけた停止確認、Checkpoint・Worktree・操作履歴・Local/Remote Gitの照合結果、未確認操作を永続化する。未確認Gitや差異があればCANCELINGと予約を維持し実行枠を解放、安全確認後のみ予約を解放する。取消後の整理は即時＋5秒間隔3回、失敗時PAUSEDを維持する。
- 報告（未検証）: 【23-C1 提案・再試行】CP/main.rs:395-451、runner_workflow_recovery.rs:11-72,104-118は保存済み結果の復旧を行う。工程期限の監視と失敗別の自動再試行は確認できない。WF/plain_result.rs:13-25のTIMED_OUT受領やexecution_result/correction.rs:123-160の修正回数では代替できない。工程開始・期限、失敗識別子、再試行可否・再計画要否、消費回数、後続Execution IDを保存し、旧停止・解放後だけ一度作成する。requirements/04-workflow.md:239-251に従い切断、評価後修正、実行失敗を分ける。実行失敗の数値上限は指定資料から確定できない。
- 報告（未検証）: 【21-C2 現状・Runnable】CP/main.rs:209-212,238-240,280-283のAdmissionPolicyは任意。WF/request_initial_plan_store.rs:400-483はGeneration行をFOR UPDATE NOWAITで確保し、QUEUED数と投入件数をProject・全体で判定する。claim_reservation.rs:81-146,184-242,368-405はGeneration更新で直列化し、Claim・Lease・予約・Execution・Outboxを判定して保存する。assignment_change.rs:257-293とqueue_handoff.rs:425-443の再投入、CP/runner_task_receipt.rs:393-405の再開には同等の容量判定が見当たらない。再開では既存Claimと予約を二重計上せず増分だけを判定する。
- 報告（未検証）: 【21-C2 現状・公平性と拒否】CP/runner_queue_handoff.rs:19-71、WF/queue_handoff.rs:407-507は安全操作を先行し、Project別候補をカーソルで巡回する。dispatch_onceの呼出しはCP/runner_task_receipt.rs:1840-2091の試験内で、通常受領への接続は確認できない。WF/runner_receipt.rs:117-246,252-343の依存・FIFO・予約・競合検査を維持する。CP/task_receipt.rs:306-347は再試行時刻を返す一方、WF/runner_receipt.rs:483-490とCP/runner_task_receipt.rs:505-512では容量拒否がQUEUE_FULLに集約され時刻がない。全経路で理由と再試行時刻を保持する。
- 報告（未検証）: 【21-C2 現状・解析】CP/baseline_analysis_batch.rs:93-163は一括対象を同一取引で予約し、automatic_analysis.rs:31-48,142-217は初回解析を順次発行、runner_initial_analysis_claim.rs:70-119が取得する。browser_improvement_analysis.rs:108-171は改善解析を予約し、runner_improvement_analysis.rs:117-131,194-264,275-307が取得・記録読込・進捗更新を行う。DB/20261219020000_improvement_analysis/migration.sql:14-33のRunner単位の一意制約はあるが、WF/assignment.rs:295-315,478-495のHighLoadJobQueueを両解析で共通計上する処理は確認できない。予約・実行中の対象を両上限で原子的に計上し、再送は再利用、終了・失効時は一度だけ解放する。
- 報告（未検証）: 【21-C2 現状・安全系】CP/db.rs:16-39,106-155は通常4接続、安全3系統各2接続を分離するが、操作処理は共通Controllerの取引ロックとProjectロックを取得する。main.rs:402-451が常駐処理を起動。Heartbeatはrunner_task_liveness.rs:201-275,332-371で保存後204。取消はcancel_safety_outbox.rs:19-50からSTOPを発行しrunner_task_command_claim.rs:169-193で通常取得に先行。結果・Git報告はrunner_task_plain_result.rs:126-140、runner_task_liveness.rs:279-329からrunner_result_safety.rs:27-79、WF/git_operation_report.rs:39-53へ進む。SafeStopも現在Result系統。Workflow結果はCP/runner_task_workflow_replay.rs:104-143で同期処理し、復旧には通常プールを使う。WF/safety_outbox.rs:156-181はProject別順位で取得するが、固定LIMIT内に長期保留が集中した場合の進行保証は追加検証が必要。
- 報告（未検証）: 【21-C2 提案】requirements/10-deployment-and-quality.md:115-116,163-167,198-200に従い、Heartbeat後続処理、CancelとSafeStop、ResultとReportの各系統を通常処理の接続待ちから分離する。受付済み操作は永続記録から再取得し、処理待ちを外部再送に戻さない。共通Controllerの単一Active条件は維持する。implementation-tasks/17-phase-2/evidence/AWOP-17-21-C1.md:43-69では集中時の別Project開始中央値34.279ms、停止確認360.623ms。各3回の読込負荷比較であり、接続取得・指示待ち・処理時間を分けて再計測する。性能閾値は固定しない。
- 報告（未検証）: 【既存の試験証拠】CP/runner_safety_lease_test.rs:65-301は更新競合、失効時のLease保持、停止証明後の解放を確認するがSTOPを試験内で挿入する。runner_task_checkpoint_store.rs:256-311,402-562は旧Session拒否・競合・再送を、runner_task_receipt/reapproval_test.rs:1390-1467は手動WAITING・停止記録・競合更新後の再開を扱う。cancel_repository_test.rs:125-566、runner_safety_cancel_test.rs:5-242は取消原子性と切断先への再配信防止を扱う。claim_reservation_admission_test.rs:8-55、runner_safety_ingress_test.rs:138-318、runner_result_safety.rs:150-350は容量判定・通常接続枯渇・再起動復旧の部分証拠となる。いずれも今回の実行結果ではない。
- 報告（未検証）: 【追加試験と統合順】専用DBと制御時計で30秒・60秒の直前・一致・直後、Heartbeatのみ継続、旧停止前後、別Runner・旧通知、未解決依存・Blocker、解除後並行RESUME、取消競合、Git差異、工程失敗の重複・再起動・再計画・上限を通常起動から検証する。次に一括再解析と改善解析を同時飽和させ、両上限の最終枠競合、拒否時の部分保存なし、他Projectの受領からSTART取得、安全受付からACK・監査・Lease解放までを確認する。23-C1が停止証明・状態遷移・再試行を先行し、21-C2が容量・公平選択・安全系統を統合する。共有箇所はCP/main.rs:395-451、runner_task_liveness.rs:163-275、runner_task_receipt.rs:387-437、runner_result_safety.rs:27-79、WF/stop_result/safety.rs:170-307、resume_persistence.rs:215-255、claim_reservation.rs:81-146。各共有箇所の変更担当を一本化する。

## Follow-up

- 両TicketのWrite Scopeに不足する通常HTTP入口、起動配線、DB migration、共有試験の所有範囲を調整する。Workflow側の変更が必要な場合は他Repository変更禁止を維持し、別の正式な作業範囲として扱う。
- 工程タイムアウトと実行失敗の再試行上限、再接続時の停止・照合結果を送る公開契約、解析の容量計上単位を実装前に確認する。Runner・Protocol・Repository Map内部は今回の読み取り範囲外であり、端末停止や解析取得内部の挙動は未確認。
