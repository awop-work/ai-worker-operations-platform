# migration-closure-control-service-composition 実行Summary

- Task: migration-closure-control-service-composition
- Worker: slot-2
- Attempt: 14d4f395-523f-4343-b5a0-c080db2206d7
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:43:47.292Z

## 実行結果

旧本番のプロセス所有処理を列挙し、配布 Rust の main と照合した。Rust には各分野の worker が登録されているが、旧 Integrated Cancel/Revert の保存済み状態を同じ条件で復旧する経路と、旧 HEARTBEAT queue の再処理は確認できなかった。指定された既知一覧ディレクトリは spec の両固定版に存在せず、一覧外かどうかの判定と保存済みデータの完全な互換性確認は未完了。

## 変更Path

- なし

## 検証

- git show / git grep 26d9455 と 81a55d6、および spec の c4d13d8b と 5745daea の git ls-tree: 読み取り専用で確認。両 spec commit は存在するが、指定された docs/migrations/rust/2026-11-30-parity は両 tree に存在しない。テストや実 DB 操作は行っていない。Git は一時キャッシュ作成不可の警告を出したが、調査コマンドは結果を返した。

## Findings

- 報告（未検証）: 共通の起動・停止: 旧 src/instrumentation.ts:436-460 は Node runtime で owner.start を待ち、package.json:24 の通常 start は NEXT_MANUAL_SIG_HANDLE=1 を設定する。SIGTERM/SIGINT では owner.stop を待ち、workflow と各 worker を止めて Prisma を切断する（src/instrumentation.ts:402-433、src/auth/server-runtime-owner.ts:868-875）。Rust crates/awop-control-plane/src/main.rs:49-50,107-112,281-357 は --serve で worker を起動し、SIGTERM/Ctrl-C で watch を通知して join 後に pool を閉じる。以下の Rust worker は原則として停止通知を受け、実行中の処理を終えて終了する。
- 報告（未検証）: 最終処理 command の保存済み continuation: 旧 src/auth/server-runtime-owner.ts:417-429,633-645 は queue persistence が存在する場合、起動を待って resumePendingContinuations を一度実行する。独立 timer はない。Rust main.rs:290-317 の本番 finalizer recovery は runner_workflow_finalizer_recovery.rs:535-605 で未処理の DELIVERED continuation と finalizer pending evidence を周期的に走査する。判定は対応処理あり。ただし旧 queue の全保存形式との互換性は未検証。
- 報告（未検証）: Integrated Cancel/Revert の起動時復旧: 旧 src/auth/server-runtime-owner.ts:645 と src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:96-115,172 は Runner transport の有効・無効にかかわらず recover を一度待つ。src/control-server/persistence/integrated-cancel-revert-readiness.ts:288-305,373-387 は POST_REVERT_READY binding と成功済み RESULT_RECEIVED handoff を走査し、保存済み observation から terminal を再適用する。Rust main.rs:303-308 は周期的な runner_remote_cancel_recovery.rs:12-27,30-88,133-165 を起動するが、候補と revert::prepare は追加の result metadata と evidence summary を要求し、旧 recover と同一の候補条件ではない。旧保存済み状態がその条件を満たさない場合、この起動復旧は引き継がれない可能性がある。Rust の停止時は処理中の単位を終え、次回周期で再走査する。判定は部分対応・旧データ互換性未確認。
- 報告（未検証）: Safety liveness: 旧 src/auth/server-production-runtime.ts:592-621 は NODE_ENV=production で設定を必須とし、src/auth/server-runtime-owner.ts:649-685 の liveness worker は HEARTBEAT と LEASE_EXPIRY を扱い、起動直後に期限切れ lease を発見・処理する。src/control-server/task-assignment/queue/queue-safety-persistence.ts:414-433 は保存された heartbeat の再投入を行う。Rust main.rs:334-339 と lease_expiry_worker.rs:230-260 は lease expiry を周期発見・復旧するが、safety_outbox.rs:9-25 に HEARTBEAT kind はなく、runner_task_liveness.rs:166-185,291-322 の heartbeat 更新は受信経路である。判定は lease expiry 対応、旧 heartbeat queue 再処理は配布本番の起動 worker に対応なし。旧 heartbeat 処理は queue-repository.ts:1244-1249 では業務 mutation を行わず、acknowledgement が中心であるため、実害と移行時の残存データの扱いは別途確認が必要。
- 報告（未検証）: Safety cancel / safe-stop / result: 旧 src/auth/server-runtime-owner.ts:655-685 は CANCEL・SAFE_STOP と EXECUTION_RESULT・EXECUTION_REPORT の lane を起動し、直後から耐久 backlog を処理する。停止時は timer を解除し現在の tick を待つ（同:175-245）。Rust main.rs:290-302 は cancel_safety_outbox.rs:177-218 と runner_result_safety.rs:314-370 を起動し、CANCEL、SAFE_STOP、EXECUTION_RESULT、EXECUTION_REPORT を周期的に復旧する。SAFE_STOP は旧 cancel lane から Rust result worker に移っている。判定は対応処理あり、旧保存形式の網羅的互換性は未検証。
- 報告（未検証）: 自動初期分析: 旧 src/auth/server-runtime-owner.ts:493-502,689-695 は productionInitialAnalysis が有効かつ Runner transport が ENABLED の場合に開始する。src/control-server/analysis/automatic-initial-analysis.ts:114-125,197-220 は保存済み要求を既定 5 秒後から走査し、送出済みは自動再送せず、停止時に timer と処理中のページを待つ。Rust main.rs:107,283-288 の --serve は automatic_analysis.rs:29,57-63,262-275 を開始し、保存済み要求を周期処理する。判定は対応処理あり。
- 報告（未検証）: Task workflow と自動 finalizer: 旧 src/auth/server-runtime-owner.ts:697-708 は常に workflow continuation を起動し、保存済み workflow result と、利用可能な場合の accepted verification finalizer を走査する。src/control-server/workflow/task-workflow-continuation-process.ts:18-37 は即時実行後に周期実行し、停止時に進行中 poll を待つ。Rust main.rs:319-325 は runner_workflow_recovery.rs:94-107,135-161 を起動し、保存済み workflow result を直ちに走査する。自動 finalizer は main.rs:310-317 と runner_workflow_finalizer_recovery.rs:535-579 の別 worker が周期走査する。判定は対応処理あり。ただし候補条件と全 stage の実質的同等性は未検証。
- 報告（未検証）: Rust main.rs:327-332 は設定済み Artifact storage がある本番で artifact_recovery.rs の追加 worker も起動する。旧 owner の起動項目に対応付ける根拠は確認できておらず、旧項目の欠落判定には含めない。

## Follow-up

- spec の固定版で存在する既知一覧の正しいパスまたは該当資料を提示し、今回の差分が一覧外か照合する。
- 旧版で生成した POST_REVERT_READY／RESULT_RECEIVED の実際の保存形を、Rust recovery の candidate、evidence および generation 条件と照合し、専用テスト DB で再起動復旧を検証する。
- 旧 HEARTBEAT 永続レコードの再投入・acknowledgement と Rust への移行条件を確認し、残存状態に業務上の影響があるか判定する。
- 各 worker の旧保存形式と Rust の候補条件、特に finalizer continuation、safety queue、workflow 全 stage を実 DB の移行検証で照合する。
