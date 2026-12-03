# migration-acceptance-scenarios-03 実行Summary

- Task: migration-acceptance-scenarios-03
- Worker: slot-3
- Attempt: 118d19f4-7321-42d2-a10c-0517f367fa43
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:18:07.742Z

## 実行結果

AC-06、AC-07、AC-23の一部を固定版で照合した。通常のRunnerによる受領・再開は旧TSから配布Rustで変わる。一方、待機後の全経路、Repository移管、負荷制限と公平性の本番配線・試験は全数照合できていないため、移植差の全数判定は未完了。

## 変更Path

- なし

## 検証

- git rev-parse --verify 対象コミット: Control Plane、Runner、Protocolの指定された旧版・配布版のGitオブジェクトを確認した。
- git show、git grep、rgによる固定版コードと指定文書の読取: 読み取りのみ実施。テスト、実VPS、実S3、VM、GitHub操作は実行していない。過去の実測は既存の移植調査記録として引用した。

## Findings

- 報告（未検証）: AC-06・AC-07の通常動作差: 旧Runner 84ab9b8は認証済みの受領・再開要求をControl Planeへ送信し、受理内容を記録する。配布Runner f25d5bcは送信前に実行ホストを要求するが、通常起動では供給されず停止する。旧 src/runtime/remote-cancel-production-host.ts:1683、src/transport/task-transport-http.ts:911、src/execution/task-execution-gate-preparation.ts:144、Rust crates/awop-runner/src/runtime.rs:666、:676、:1348。既存の比較記録 docs/migrations/rust/2026-11-30-parity/verification.md:32-41 は通常起動のコード経路の照合であり、署名済みRunnerによる受領から完了までの実測ではない。
- 報告（未検証）: AC-06: Control Plane 81a55d6の受領処理には担当者一致とREADY状態を条件とする更新、Queue更新、Claim作成がある（crates/awop-control-plane/src/claim_reservation.rs:246、:278、:284、:290）。ただしこれらの存在だけで、要件の全認可・競合・Binding条件が旧版と同等とは判定できない。
- 報告（未検証）: AC-06・旧試験だけの機能: 旧CP 26d9455の子Task一括受領は子ごとにsavepointを置き部分拒否できるが、通常サービスからの呼び出しは確認されず、単体・結合試験が直接呼ぶ。Rustの受領は1要求に単一Task IDで、同一の一括APIは未特定。旧 src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:611、:699、tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:986、:1050、Rust crates/awop-control-plane/src/runner_task_receipt.rs:74、:381。根拠の整理は docs/migrations/rust/2026-11-30-parity/standalone-capabilities.md:27。
- 報告（未検証）: AC-06・受領の並行／再送: 既存のローカルDB比較では、別Runner・別操作キーの競合は両版とも一方のみ受理。同一Runner・同一キーの同時要求は旧版が両方ACCEPTED、Rustは一方ACCEPTED・一方DUPLICATEで、各版ともClaim、Lease、Execution、START命令は各1行。受領後の保存命令をINVALIDATEDにして再送すると、旧版は元Executionを返し、RustはREJECTED／OPERATION_STALE。docs/migrations/rust/2026-11-30-parity/all-findings.md:47-48、standalone-capabilities.md:34-37。これは既存記録の実測であり、今回再実行していない。
- 報告（未検証）: AC-07: 旧CPの src/control-server/task-assignment/queue/waiting-lease-release.ts:351、:442、:517-522 は停止確認を必要とするLease解放処理を持ち、waiting-resume.ts:168-169は解放済みLeaseを検査する。Rustには待機Taskと依存情報の受領判定（crates/awop-control-plane/src/receipt_waiting_admission.rs:14-40、:96、:133-157）および再開入口（runner_task_resume.rs:58）がある。各処理の存在は、依存待ちへの移行からプロセス停止、別Task受領、Baseline再確認、Checkpointからの再開までの一連の同等性を証明しない。
- 報告（未検証）: AC-07・Queue順: 旧単体 evaluateQueue と通常Runnerの選択は別実装。通常Runnerでは旧版・RustともProject内QUEUEDの先頭をsequenceとentry IDで選んだ後に適格性・依存を確認し、先頭が不適格でも次を選び直さない。旧 src/control-server/task-assignment/queue/queue-ordering.ts:154、:637、tests/integration/awop-06-05-queue-ordering.test.ts:340、Rust crates/awop-control-plane/src/runner_task_read.rs:221、runner_task_receipt.rs:223。比較記録は docs/migrations/rust/2026-11-30-parity/standalone-capabilities.md:26。
- 報告（未検証）: AC-23・Repository所有: 旧CPはCanonical Identityのtransaction lockとDBの部分一意制約を前提にする（src/control-server/persistence/repository-ownership/repository-ownership-repository.ts:532-538、:564、:973）。Rustは登録入力をcanonical_identityで正規化する（crates/awop-control-plane/src/browser_repository_register.rs:65、github_repository_probe.rs:140）。これだけでは同時登録の敗者応答、unregister、移管条件の同等性は確定しない。旧識別子host/owner/repoの保存状態では設定GETが旧200・Rust 503、owner/repoに変えると両版200という既存実測がある（docs/migrations/rust/2026-11-30-parity/verification.md:19）。
- 報告（未検証）: AC-23・公平性と容量: 旧CPにはProject公平な候補選択関数と単体試験がある（src/control-server/task-assignment/queue/queue-scheduler.ts:308、:407、tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts:20）。RustにもFIFO候補のProject別巡回関数と単体試験があるが、固定版の crates/awop-control-plane/src 内で確認できた呼び出しは当該単体試験のみ（assignment.rs:128、:227-250）。旧関数の通常本番配線も確定できておらず、関数の存在や未配線だけから旧本番の公平性喪失とは断定できない。RustにはProject・サービス上限と安全容量の判定（assignment.rs:296-298、:397-456）と受領時のDB試験（claim_reservation.rs:493）があるが、AC-23の全資源・競合・安全処理の受入を証明するものではない。
- 報告（未検証）: 正式に延期された範囲: AC-23の要件 requirements/12-acceptance-scenarios.md:291-301 は、AWOP-10-08の自動試験を合成Dataと専用DBに限定し、実VPSのLoad／Soak、再起動、Memory圧迫、2 GB／4 GB容量合否を受入条件から外して未確認とする。B-09承認前はProduction数値を確定しない。
- 報告（未検証）: Phase 1の優先範囲: docs/dev/task-workflow-phase1-delivery-20261009.md:7、:19-25、:29 は、専用DBで本人受領からDONEまでの正常経路を記録する一方、Map同期とFinalizer監査保存の拡充を次フェーズへ送り、Map未同期だけではDONEを止めないと明記する。このPhase 1受入を旧全機能ACの達成と同一視しない。実AI、製品OS隔離、外部GitHubでの製品Finalizer操作の実証でもない。
- 報告（未検証）: 試験範囲の限界: 既存の移植調査は旧テスト5,214宣言を索引化しているが、全期待値の一対一比較は未完了。旧DB結合190ファイル中15ファイルは正常終了せず、Rust側ignore指定32件中8件はCIの明示実行対象に入らないと記録されている（docs/migrations/rust/2026-11-30-parity/all-findings.md:79-88）。本調査でも対象ACの全旧試験とRust試験、Production composition、DB mutationを網羅できていない。

## Follow-up

- AC-06のWebとCLIの認可・Runner Binding・子Task受領、AC-07の停止確認からCheckpoint再開まで、AC-23の登録競合・unregister・公平性・上限と安全処理を、旧通常入口からDB更新と対応試験まで固定版で継続照合する。
