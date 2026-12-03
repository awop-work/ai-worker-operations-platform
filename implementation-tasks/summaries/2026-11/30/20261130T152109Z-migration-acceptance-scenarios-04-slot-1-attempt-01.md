# migration-acceptance-scenarios-04 実行Summary

- Task: migration-acceptance-scenarios-04
- Worker: slot-1
- Attempt: 8dcde9ce-1481-4344-8f36-6bc1efb8f536
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:21:09.460Z

## 実行結果

AC-08、AC-13、AC-14の一部を固定版で照合した。AC-14の手動統合確認には配布Rust側の実行接続を確認できない重要な差分候補がある。一方、全経路と全試験の照合は完了していないため、移植差の全数調査としては未完了。

## 変更Path

- なし

## 検証

- git rev-parse / git show / git grep（指定固定版の読取）: Control Plane 26d9455・81a55d6、Runner 84ab9b8・f25d5bc、Protocol 11c5bc6・529b060を確認。実行テストは行っていない。

## Findings

- 報告（未検証）: 【AC-14・通常動作の差分候補】旧Runner 84ab9b8は本番Ingressで統合確認を専用処理へ分岐し（src/execution/runner-task-ingress.ts:704、807）、Runtimeの検証portがSnapshot、対象、RepositoryとRemoteを渡して検証する（src/runtime/main.ts:400、428）。旧実装はRevertも確認する（src/repository/manual-integration-verification.ts:737、1185）。一方、Rust f25d5bcはINTEGRATION_CONFIRMATIONの入力形式を受け付けるが（crates/awop-runner/src/execution/ingress.rs:265）、該当文字列の検索では対応する検証実行を特定できず、installed VM経路は限定されたCOMMAND以外やreviewSnapshotId付き入力を拒否する（crates/awop-runner/src/runtime/installed_vm_task.rs:178、439）。これは手動確認が旧版どおり完了しない可能性を示すが、配布入口から全分岐までの追跡と実測が未完了のため、欠落を確定していない。旧試験は一時Git remoteを使うIngress試験を持つ（84ab9b8:tests/integration/awop-09-21-c8-d1-runner-manual-integration-command.test.ts:124）；試験の存在と本番接続は別の根拠として扱った。
- 報告（未検証）: 【AC-14・正式延期】2026-10-09 Phase 1記録 docs/dev/task-workflow-phase1-delivery-20261009.md:19-23 はMap同期とFinalizer監査保存の拡充を次フェーズへ送り、Map未同期だけではDONEを止めないと明記する。旧Control Plane 26d9455:src/control-server/task-assignment/task-state-lifecycle.ts:638-649 とRust 81a55d6:crates/awop-control-plane/src/workflow.rs:113-132 は、ともにVerifier、Evaluator、Commit／Remote一致、Finalizer、統合、Human Gateを要求し、baselineMapUpdatedをDONE条件に含めない。Rustのブラウザ確認経路もこの判定を呼ぶ（81a55d6:crates/awop-control-plane/src/browser_integration_confirm.rs:287）。これはPhase 1で明示された範囲であり、Map未同期のみを移植退行とは判定できない。
- 報告（未検証）: 【AC-13・確認した範囲】旧Runner 84ab9b8:src/finalizer/git-finalizer.ts:972-1043 はPUSH成功、cleanなSnapshot、対象CommitとRemote branchを検査し、既存PRを照合した後にDraft PRを作る。Rust f25d5bc:crates/awop-runner/src/finalizer/reconcile.rs:25-107 もRemote SHA、既存PR、再照会を扱う。RustのFinalizer本体はJournalとSnapshotを使う（同版 crates/awop-runner/src/finalizer.rs:129、217-315）。これらは個々の共通処理の存在を示すが、自動設定の既定値、全操作の順序、Audit、失敗時のTask状態、配布経路の同等性を検証した結果ではない。Phase 1記録は実GitHubへの製品Finalizer操作を実証していないと明記する（docs/dev/task-workflow-phase1-delivery-20261009.md:21-23）。
- 報告（未検証）: 【AC-08・確認した範囲】旧Runner 84ab9b8:src/transport/heartbeat-lease.ts:15-17、469 とRust f25d5bc:crates/awop-runner/src/transport/heartbeat.rs:6-8、224 はHeartbeat／Leaseの10秒間隔と60秒の更新失敗判定を持つ。旧Ingressは停止期限30秒を設定する（84ab9b8:src/execution/runner-task-ingress-parsing.ts:84、src/execution/runner-task-ingress.ts:186）。Rustの定数と判定の存在だけでは、process group停止、Checkpoint、強制終了、再接続後のCancel cleanupまでの本番接続や同等性は確認できない。Rustにはcleanup失敗状態を扱うコードがある（f25d5bc:crates/awop-runner/src/recovery/cancel_cleanup.rs:5、182）が、AC全体の完了を示す根拠ではない。
- 報告（未検証）: 【試験・読取範囲の限界】Phase 1の統合記録はlocal Gitと専用DBによる正常経路を記載し、実AI、製品OS隔離、外部GitHub操作を実証対象外としている（docs/dev/task-workflow-phase1-delivery-20261009.md:7、23）。移行記録は結果返送後の旧専用DBゲート11ケースのうち、Rustで直接対応する実DB試験を特定できない8ケースが残るとする（docs/migrations/rust/feature-inventory.md:141）。今回は指定範囲の一部を固定コミットから読み、実VPS、実S3、VM、GitHub操作およびテスト実行は行っていない。Protocolの旧・新契約、AC-08のControl Plane側失効と競合、AC-13の全経路、AC-14のRust実行経路と対応試験は未照合。したがって、上記以外に差分がないとは結論できない。

## Follow-up

- 同じ固定版でAC-14のINTEGRATION_CONFIRMATIONを配布Runtimeの入口から結果返送まで追跡し、旧本番経路と対応試験を個別照合する。
- AC-08の失効・停止・再接続・取消しとAC-13の自動／手動設定、順序、Audit、失敗時状態を、旧TS本番、Rust配布経路、各試験の順に照合する。
