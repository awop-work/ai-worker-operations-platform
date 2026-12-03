# migration-acceptance-scenarios-01 実行Summary

- Task: migration-acceptance-scenarios-01
- Worker: slot-1
- Attempt: 5303b12a-11a4-4172-b6b6-0b7e8dcbca66
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:17:57.344Z

## 実行結果

AC-01〜03について、通常Runnerの受領・判断回答・Finalizer、Request再送、Workflow継続、受領競合の差を確認した。各ACの全経路・全試験の照合には至っていないため、移植差の全数確定ではない。

## 変更Path

- なし

## 検証

- git rev-parse --verify（指定された各比較コミット）: Control Plane、Runner、Protocolの旧・新コミットをローカルで確認した。比較は既存コードと記録の読取のみで、新たなテストや外部接続は行っていない。

## Findings

- 報告（未検証）: 比較版: Control Plane 旧26d9455／配布81a55d6、Runner 旧84ab9b8／配布f25d5bc、Protocol 旧利用側11c5bc6／配布固定先529b060。以下の既存実測記録は仕様Repositoryのdocs/migrations/rust/2026-11-30-parity/にあるが、仕様RepositoryとWebの固定コミットは今回確認していない。
- 報告（未検証）: AC-01［通常・再送差］承認済みRequestの作成を同じ操作キーで再送すると、旧TSは非公開Requestの読取条件により競合、Rustは本人とIDが一致する既存行を読み直して201を返す。旧Control Plane 26d9455:src/control-server/request/request-api.ts:444-452、配布81a55d6:crates/awop-control-plane/src/request_mutations.rs:321-360、browser_requests.rs:137-149。承認済みRequestの影響分析GETは本人に対して旧404／Rust 200、草案状態では両版200という既存実測もある。非公開草案が他人に漏れるという結論はこの差からは出ない（spec:docs/migrations/rust/2026-11-30-parity/all-findings.md:36-39）。
- 報告（未検証）: AC-01［会話差］旧RunnerはClaude CodeのJSON result内の通常会話本文を取り出すが、配布Rustは本文だけの旧形式を通常会話結果として受理できない。CLIからの質問回答・Request進行に影響する。旧Runner 84ab9b8:src/runtime/cli-adapters/local-cli-adapter.ts:291,609、配布f25d5bc:crates/awop-runner/src/cli_adapters/mod.rs:229,400、claude.rs:25。会話結果の再送も、同一復元世代の再接続後に旧版は現Sessionで再送する一方、RustはSessionを含む紐付け照合で進めない条件がある（旧src/runtime/runner-conversation.ts:924,961、新crates/awop-runner/src/runtime/installed_conversation.rs:119,429）。
- 報告（未検証）: AC-02・AC-03［通常動作の主要差］旧Runnerは受領要求の結果を受け、成功時にClaimを紐付けて保存する（84ab9b8:src/runtime/main.ts:1142-1166）。配布Rustの通常構成はTaskHostを与えず、受領・再開はreceipt_readyを要求するためHTTP送信前に利用不可となる（f25d5bc:crates/awop-runner/src/runtime.rs:666-702,1103-1140、runtime/installed_vm_task.rs:60-69）。サーバー側の受領APIが存在することや、テスト用Hostを渡した結果は、通常配布Runnerによる完走の証明にはならない。
- 報告（未検証）: AC-03［判断・Finalizer］旧版には判断回答送信とFinalizer開始を通常サービスに接続する経路がある。配布Rustは選択肢の送信にTaskHostのreceipt_readyを要求し、手動FinalizerもTaskHostを要求する。選択肢の表示自体は別である。旧Runner 84ab9b8:src/runtime/cli-task-coordinator.ts:821、src/runtime/remote-cancel-production-host.ts:1559、新f25d5bc:crates/awop-runner/src/runtime.rs:983-988,1019-1025,1147-1161。受理済み判断回答の同一Executionへの再送は、旧Control PlaneがDUPLICATEとExecution IDを返すのに対し、RustはREJECTED／EXECUTION_STALEを返す（旧26d9455:src/control-server/task-assignment/task-decision-answer.ts:86、新81a55d6:crates/awop-control-plane/src/runner_task_decision.rs:135）。
- 報告（未検証）: AC-03［競合の既存実測］同一担当者の2台のRunnerが異なる操作キーで同時受領した各2試行では、旧・新とも片方だけACCEPTEDで、Claim・Lease・Execution・START命令は各1行。同一Runner・同一キーでは旧がACCEPTED／ACCEPTED、RustがACCEPTED／DUPLICATEだが、保存は各1行。記録はspec:docs/migrations/rust/2026-11-30-parity/receipt-concurrency.tsv:1-9。これは2人の利用者、Web対CLIの競合、敗者へのAssignee表示、Change Reservationの全条件を実証したものではない。
- 報告（未検証）: AC-02［結果継続の条件差］既存比較では正規受領後のExplore／Implementation結果は両版204で次命令を作るが、元命令は旧ACKNOWLEDGED、RustではSENTのまま。WRITE予約を持たない旧Implementation試験の状態では旧は結果を受理し、Rustは409；有効な予約を追加するとRustも受理する。旧試験は26d9455:tests/integration/awop-04-13-result-continuation.test.ts:231,473,508、比較結果はspec:docs/migrations/rust/2026-11-30-parity/workflow-verification.tsv:2,7-8。予約なしの試験状態を通常本番状態と断定しない。
- 報告（未検証）: AC-02［評価後の影響レビュー］旧試験のRepository所属Code Graph Nodeを参照する状態では、旧TSは評価PASS後に影響レビュー命令を生成し、RustはEMPTYを返す。Project所属Impact Nodeでは両版が命令を生成するが、Rustには旧版のreplanContextがない。旧26d9455:tests/fixtures/task-workflow-continuity.ts:152、src/control-server/workflow/task-workflow-production-continuation.ts:110、新81a55d6:crates/awop-control-plane/src/runner_workflow_impact_context.rs:72、runner_workflow_explore_continuation.rs:369。条件別の既存実測はspec:docs/migrations/rust/2026-11-30-parity/lifecycle.mdの「影響レビューの命令を取得できる条件」。実データの該当頻度と後続影響は未確認。
- 報告（未検証）: AC-02［旧試験だけの構成］子Task再計画の再承認予約をRESERVED／OPENからCOMMITTEDに進める旧機能は、直接構成した試験にあるが旧通常構成は渡していない。Rustに同じ更新が見つからないことだけを旧通常機能の欠落としない。旧26d9455:src/control-server/workflow/child-task-replan-production-composition.ts:411、tests/integration/awop-07-10-production/child-task-replan.test.ts:1003、新81a55d6:crates/awop-control-plane/src/runner_workflow_replan.rs:138。旧関数の通常呼出しと試験構成の整理はspec:docs/migrations/rust/2026-11-30-parity/all-findings.md:61-68。
- 報告（未検証）: AC-02［正式延期］2026-10-09 Phase 1ではMap同期とFinalizer監査保存の拡充は次フェーズ。Map未同期だけではDONEを止めず、baselineMapUpdated=falseと既存Map Versionを保持する。Verifier／Evaluator、検証内容とCommit・Remote変更の一致、必要なFinalizer、統合Evidence、未解決Human Gateなしは必要。したがってAC-02本文のMap更新をPhase 1のDONE必須条件として扱わない（spec:docs/dev/task-workflow-phase1-delivery-20261009.md:19-23）。旧Map適用処理には最後の条件を満たしたREVIEW TaskをDONEにする処理があるが、Rustの適用処理はMap更新記録までで、配布時の自動起動経路は未確認（旧26d9455:src/control-server/persistence/map-change-set-apply-repository.ts:1457,1479、新81a55d6:crates/awop-control-plane/src/map_incremental_application_write.rs:144）。
- 報告（未検証）: ［試験範囲と限界］Phase 1引渡しの正常経路は専用ローカルDBで1 pass、実childとローカルGitを使ったが、synthetic Node Providerとテスト専用OS／Policy能力を使用しており、実AI・製品OS隔離・外部GitHub Finalizerの実証ではない（spec:docs/dev/task-workflow-phase1-delivery-20261009.md:5-9,21-23）。今回、実VPS・S3・VM・GitHub操作や試験の再実行は行っていない。AC-01の全認可・公開条件、AC-02の両実CLIから統合までとDemo 3回連続、AC-03のWeb対CLI／異なる利用者の全競合・表示・安全停止は未確認。旧試験の網羅的な期待値とRustの対応の全数照合も未完了である。

## Follow-up

- 全数調査の完了には、指定範囲内でACごとの残る認可・公開・再計画・DONE・競合テストと固定版の本番入口を照合し、既存実測の条件を個別に対応付ける必要がある。
