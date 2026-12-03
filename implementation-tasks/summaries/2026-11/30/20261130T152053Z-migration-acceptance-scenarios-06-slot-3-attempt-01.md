# migration-acceptance-scenarios-06 実行Summary

- Task: migration-acceptance-scenarios-06
- Worker: slot-3
- Attempt: 1d5c8ac5-4efa-4e7e-80bb-b5d376de6baa
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:20:53.868Z

## 実行結果

AC-10、AC-19、AC-21について、通常経路に影響する差と、旧試験だけで確認された範囲を調査した。3 AC全体の移植差の全数照合には至っていない。

## 変更Path

- なし

## 検証

- 固定コミットの git ls-tree / git show と、指定された移植調査記録の読取: 読取のみ実施。新たな実測やテスト実行はしていない。git は一時キャッシュを作れない警告を出したが、記載したソースは読み取れた。

## Findings

- 報告（未検証）: 【AC-10・観察】Artifact本体の書込後に共有のDB確定が失敗した場合、旧Control Plane 26d9455 の src/control-server/artifact/artifact-share-ingress.ts:1220-1239 は例外時に補償処理を待つ。配布版 81a55d6 の crates/awop-control-plane/src/runner_artifact_ingress.rs:273-282 はSTAGINGを確定し、crates/awop-control-plane/src/artifact_recovery.rs:12-16,145-160 は1分以上経過したSTAGINGを復旧対象とし、削除予定監査を記録する。既存の同条件実測では旧版409・即時削除、Rust版503・直後は本体とSTAGINGが残り、復旧ワーカー再起動後に削除と監査が行われた（spec docs/migrations/rust/2026-11-30-parity/verdict-details.md:23）。
- 報告（未検証）: 【AC-10・試験範囲】既存記録は旧TSとRustで暗号化Artifact Volumeを相互に読み戻したと報告するが、AC-10の全quota、確認画面、監査、鍵管理、送信禁止条件の同等性を証明するものではない（spec docs/migrations/rust/2026-11-30-parity/test-executions.md:33）。
- 報告（未検証）: 【AC-19・通常動作】旧Runner 84ab9b8 は通常経路で認証済みTask受領・再開要求を送信するが、配布版 f25d5bc はHTTP要求前に実行ホストを要求し、通常起動構成では通過できない。根拠は旧 src/runtime/remote-cancel-production-host.ts:1683、src/transport/task-transport-http.ts:911、Rust crates/awop-runner/src/runtime.rs:666,676,1348 を追った既存記録（spec docs/migrations/rust/2026-11-30-parity/verification.md:32-36）。これはAssigneeのRunnerによるTask実行の前提に影響する。
- 報告（未検証）: 【AC-19・通常会話】旧Runner 84ab9b8 の src/runtime/cli-adapters/local-cli-adapter.ts:291-305 はCLI出力のresultから会話本文を取り出す。既存比較では、配布版 f25d5bc の crates/awop-runner/src/cli_adapters/mod.rs:229,400 と claude.rs:25 は、Claude Codeのresultに本文だけを入れた旧形式を通常会話結果として受理できず、可用性確認に5秒の期限も加わると報告している（spec docs/migrations/rust/2026-11-30-parity/findings.md:22）。会話結果の再送にも、旧 src/runtime/runner-conversation.ts:924,961 とRust crates/awop-runner/src/runtime/installed_conversation.rs:119,429 のセッション紐付け条件の差が報告されている（同:19）。
- 報告（未検証）: 【AC-19・旧試験のみ】子Task再計画の予約更新は旧試験が機能を直接組み立てて RESERVED/OPEN から COMMITTED を検証する一方、旧通常構成はその機能を渡していない。Rustに同じ予約更新がないことを、旧通常運用の機能喪失として数えられない。旧Control Plane 26d9455 の src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-composition.ts:411、tests/integration/awop-07-10-production/child-task-replan.test.ts:1003、配布版 81a55d6 の crates/awop-control-plane/src/runner_workflow_replan.rs:138、および spec docs/migrations/rust/2026-11-30-parity/all-findings.md:65。
- 報告（未検証）: 【AC-21・観察と限界】旧Runner 84ab9b8 の src/artifacts/artifact-secret-scanner.ts:530-555 に本文・metadataの検査処理があり、配布版 f25d5bc の crates/awop-runner/src/artifacts/scan.rs:102-117 に検査後の隔離入口、同:210-270 に検出・失敗時の試験がある。この対応だけでは並列上限、実行枠の分離、実送信経路の同等性は判定できない。
- 報告（未検証）: 【AC-10／AC-21・旧試験のみ】旧Runnerは通常transportにscanner・隔離・送信を組み立てるが、対象ツリーで実際の自動送信呼出しを確認できたのは試験からだけだった。Rust側に通常ホストからの自動共有呼出しが見つからないことを、旧通常機能の移植漏れとは確定できない。旧 84ab9b8 の src/runtime/remote-cancel-production-host.ts:803,818、src/artifacts/artifact-preview-share.ts:913、spec docs/migrations/rust/2026-11-30-parity/verification.md:39、findings.md:71。
- 報告（未検証）: 【正式な延期と検証条件】2026-10-09 Phase 1ではMap同期とFinalizer監査保存の拡充を次フェーズに送り、Map未同期だけではImplementation DONEを止めない。process検証はsynthetic Node Providerと試験専用OS／Policy能力を使い、実AI・製品OS隔離・外部GitHub操作の実証ではない（spec docs/dev/task-workflow-phase1-delivery-20261009.md:19-23）。この延期をAC-10／19／21の他の要件全体の延期とは解釈しない。
- 報告（未検証）: 【読取・検証の限界】指定された実VPS、実S3、VM、GitHub操作は行っていない。既存記録の実測はその記録に依拠し、今回再実行していない。AC-21のProvider権限、Repository由来通信制御、メール送信範囲、AC-19の全routing／認可条件、AC-10の全保存・quota条件の旧新照合は未完了。Protocol固定版の利用側全数照合とWeb入口の確認も未完了であり、差がないと判断できない。

## Follow-up

- 未照合の各条件について、指定固定版の通常入口から実装・保存・試験までを読み、旧試験専用の構成と製品経路を区別して継続調査する。
