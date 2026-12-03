# parity-incremental-map-lifecycle 実行Summary

- Task: parity-incremental-map-lifecycle
- Worker: slot-1
- Attempt: 256e4c25-77d9-4ae4-a789-69401aad0530
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T11:15:11.994Z

## 実行結果

81a55d6 の指定範囲を静的比較した。Rust に増分 Map の整合性判定とトランザクション内の適用処理は存在するが、通常経路からの呼び出しは指定範囲内で確認できなかった。旧実装の公開ライブラリ操作と実際の適用経路を区別して報告する。

## 変更Path

- なし

## 検証

- git show / git grep 81a55d6 の指定 read scope に対する静的調査: 実施。テストや実装は実行していない。作業ツリーの HEAD は対象コミットと異なるため、対象コミットの内容を参照した。

## Findings

- 報告（未検証）: 旧増分分析は Remote 統合確認後、base から remote commit への Generic Analyzer を実行し、変更ファイルと CONFIRMED edge の一跳び隣接ノードを scope に含める。RENAME は旧・新パスを含む（src/control-server/analysis/incremental-analysis.ts:570、:582、:609）。Rust の整合性判定は提出済み分析を検証するが、指定 Rust 範囲内でこの分析生成・隣接ノード選択の通常経路は確認できない（crates/awop-control-plane/src/map_incremental_consistency.rs:334、:428）。
- 報告（未検証）: 旧ノード分類ライブラリの操作は RENAME、DELETE、MERGE、SPLIT。RENAME と DELETE は identity が既知なら自動適用候補、未知なら承認候補。MERGE は同一 Version の非 RETIRED target、遷移と循環を検証し、既知なら自動適用候補。SPLIT は2件以上の parts を要し、常に承認候補で自動確認を拒否する。この関数は分類のみで永続化しない（src/control-server/analysis/map-node-rename-merge-split.ts:21、:287、:323、:352、:400、:443）。指定範囲内にその本番呼び出しは見当たらない。
- 報告（未検証）: 実際の旧 Change Set 適用が扱うノード操作は ADD、MODIFY、DELETE、RENAME で、DELETE は RETIRED、RENAME は同じ canonical node の identity と表示名を更新する。edge も ADD、MODIFY、DELETE、RENAME を扱い、退役ノードに接続する edge を退役させる（src/control-server/persistence/map-change-set-apply-repository.ts:967、:1026、:1068、:1126）。Rust にも同操作のスナップショット計画、rename 保存、edge 処理が存在する（crates/awop-control-plane/src/map_incremental_snapshot.rs:142、:282、crates/awop-control-plane/src/map_incremental_graph.rs:117）。MERGE／SPLIT は旧分類ライブラリの操作であり、両方の Change Set 適用がそれらを実行するとは確認できない。
- 報告（未検証）: 旧・Rust の整合性判定は、snapshot／remote commit／verified impact の不一致を承認候補、部分分析を再試行、identity 未確認とファイル RENAME を承認候補にし、一致時に適用を返す（src/control-server/analysis/incremental-consistency.ts:727、crates/awop-control-plane/src/map_incremental_consistency.rs:428）。旧適用 wrapper は永続化済み impact・integration を読み、サーバー側 identity resolver を使う（src/control-server/analysis/incremental-consistency.ts:824）。Rust publish も永続証拠と draft の照合を行い、承認済み rename または承認済み identity 不一致を条件付きで許容する（crates/awop-control-plane/src/map_incremental_application.rs:60、crates/awop-control-plane/src/map_incremental_application_proof.rs:291）。
- 報告（未検証）: Rust publish は Serializable transaction で Map Version、証拠、impact の BASELINE 化、repository head、Change Set、監査を更新する実装がある（crates/awop-control-plane/src/map_incremental_application.rs:76、crates/awop-control-plane/src/map_incremental_application_write.rs:70、:115、:132）。ただし旧適用が条件充足時に REVIEW から DONE へ Task を遷移させる効果は、Rust の同処理では baselineMapUpdated の記録までで、DONE 遷移は見当たらない（src/control-server/persistence/map-change-set-apply-repository.ts:1457、crates/awop-control-plane/src/map_incremental_application_write.rs:144）。
- 報告（未検証）: 旧 impact 無効化は指定 impact の契約・コード・impact の現在値との差分を確認し、検証 evidence を無効化、impact を PLANNED に戻して validation を外す公開 repository 操作である（src/control-server/persistence/task-impact-workflow-repository.ts:177）。Rust には evaluator の処理時に同種の差分を検出し、対象 task／repository の検証済み impact 群を PLANNED に戻し、evidence を SUPERSEDED、関連 verification snapshot を INVALIDATED にする経路が存在する（crates/awop-control-plane/src/runner_workflow_verified_snapshot.rs:238、crates/awop-control-plane/src/runner_workflow_impact_invalidation.rs:7、:49、:92）。旧の単一 impact を指定する公開操作と同一の呼び出し形態は指定 Rust 範囲内で確認できない。
- 報告（未検証）: 到達性の制限：指定範囲の検索では Rust の map_incremental_application::publish は公開定義と module 登録のみで、通常の API／Runner 経路からの呼び出しを確認できない（crates/awop-control-plane/src/lib.rs:50、crates/awop-control-plane/src/map_incremental_application.rs:62）。旧分析・分類の通常経路も指定範囲外を含む全呼び出し元の確認なしには断定できない。

## Follow-up

- 通常経路の到達性を確定するには、指定 read scope 外の composition／routing と、関連する正式要件・Ticket の読取範囲が必要。
