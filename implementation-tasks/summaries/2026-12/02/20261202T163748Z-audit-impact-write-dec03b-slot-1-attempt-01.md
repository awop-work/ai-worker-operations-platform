# audit-impact-write-dec03b 実行Summary

- Task: audit-impact-write-dec03b
- Worker: slot-1
- Attempt: 29c0a435-d866-4a6f-9ee2-bf9e02f10ed1
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T16:37:48.516Z

## 実行結果

Control Plane 固定コミット 3dc0c73554354d78095da29ef63d72f339b6bad8 の旧 TypeScript 実装と Rust 実装を机上で比較した。両者とも Task ごとの影響案１件につき Task Impact と生成 Evidence を１組保存し、Plan・承認済み Contract・依存関係と結び付ける。ただし、配布版を特定する固定参照と parity 資料の固定版を確認できず、配布物との同一性や完全な互換性は判定できない。

## 変更Path

- なし

## 検証

- git show / git grep: 指定された固定ソース、要件、既存試験を読み取り比較した。試験は実行していない。
- git show HEAD:docs/migrations/rust/2026-11-30-parity/checkout.md: 仕様リポジトリ HEAD 5745daea6056a689a71450e2ec438f8c9a3c7500 に存在しない。同 parity ディレクトリは未追跡であり、指定の固定版読取りでは参照できなかった。

## Findings

- 報告（未検証）: 観測事実・保存単位: 旧 persistPlannedTaskImpacts は各 Task の plannedImpact 配列の各要素について、projectId・taskId・配列 index から決定的な Impact ID と Evidence ID を作る。Task Impact に Map Version・Node・READ/WRITE・操作・前後状態・PLANNED・生成 Evidence 参照を保存し、生成 Evidence に Task・Contract Version・Map Version・generation・出典 Evidence ID・Plan ID・revision を記録する。出典案と関連証拠の詳細は digest に含まれ、証拠詳細全体が独立した保存行として複製されるわけではない（src/control-server/persistence/task-plan-workflow-impact.ts:32, :75, :96）。Rust store_impacts も同じ単位と主要項目を INSERT し、Evidence の ownership_kind を TASK と明示する（crates/awop-control-plane/src/request_initial_plan_store.rs:309, :345, :375）。
- 報告（未検証）: 観測事実・対象と出典: 対象は Task の Repository に属する現行 Map Version と、その Version 内の ACTIVE または PROPOSED Node。承認済み Contract に含まれる確認済みの出典 Evidence、現行 generation・基準 Commit・Map Root および Code Graph/Impact の対応が必要。Evidence が別の Code Graph に属する場合、確認済み関連 Edge と有効な両端点の証跡も digest に反映する（旧 task-plan-workflow-impact.ts:38, :58, :119、Rust request_initial_plan_proof.rs:141, :236）。要件は Task と Node の多対多、Impact の対象・前後状態・段階・Evidence を規定する（仕様 requirements/08-maps.md:164, :196）。
- 報告（未検証）: 観測事実・Plan と依存: Rust write_graph は承認済み Contract Version を持つ Task Plan と Task Group を作り、各 Task と Impact を書いた後、Task 間依存を FINISH_TO_START 行として保存する。Impact は依存行そのものには格納されない（crates/awop-control-plane/src/request_initial_plan_store.rs:20, :48, :61）。旧 admission は保存された Plan と承認済み Contract、提案順の Task を照合してから Impact を保存する（src/control-server/persistence/task-plan-workflow-admission.ts:48, :124, :156）。
- 報告（未検証）: 観測事実・通常経路: 旧 createTaskPlanWorkflowAdmission の admit は全 Task の Impact を先に保存し、同じ Plan の兄弟を含む競合 snapshot を比較して Queue 処理へ進む（src/control-server/persistence/task-plan-workflow-admission.ts:118, :156, :167, :196, :214）。Rust の Runner 会話結果処理は initial_plan::verify の後、reuse_graph が既存 Plan を見つけなければ write_graph、競合確認、enqueue_graph を行い、最後に競合判断を保存する（crates/awop-control-plane/src/runner_conversation_delivery.rs:329）。write_graph の契約は結果受領・Plan 効果・最終競合判断を同一 transaction に置く（crates/awop-control-plane/src/request_initial_plan_store.rs:18）。
- 報告（未検証）: 観測事実・再実行: 旧実装は再実行時に既存 Impact の対象・操作・前後状態・生成 Evidence の digest と generation、さらに Task の Impact ID 集合を照合し、不一致や新規不足を conflict とする（src/control-server/persistence/task-plan-workflow-impact.ts:80, :112）。Rust reuse_graph は Plan・Task・依存・Queue generation を照合し、store_impacts の reuse 分岐で各 Impact と Evidence の内容、件数を照合する（crates/awop-control-plane/src/request_initial_plan_store.rs:79, :147, :162, :173, :358, :392）。配列 index が ID の一部なので順序も識別に影響する。
- 報告（未検証）: 観測事実・利用者: 旧 admission は保存済み Impact を含む snapshot から物理・意味競合を判定する（src/control-server/persistence/task-plan-workflow-admission.ts:167, :196）。Rust の request_initial_plan_conflict::check も競合比較と判断保存に用い、対象 Node ID を判断に記録する（crates/awop-control-plane/src/request_initial_plan_conflict.rs:20, :143）。その後 runner_workflow_impact_context::read は現行 Impact Map 上の PLANNED 行を読み、検証用 context を構築する（crates/awop-control-plane/src/runner_workflow_impact_context.rs:23, :59）。
- 報告（未検証）: 観測事実・既存試験の範囲: 旧 DB 統合試験は２ Task・４ Impact・４ Evidence、並行再実行、Queue と競合判断、出典 digest 変更による拒否、古い Map・欠落 Impact 等の失敗と全体 rollback を記述するが、DB 指定がなければ skip される（tests/integration/awop-04-13-initial-plan-admission.test.ts:422, :450, :456）。Rust の隔離 PostgreSQL fixture 試験は受理・重複・変更済み結果の拒否、依存変更の拒否、Queue・競合判断と rollback を記述するが、明示的に ignore されている（crates/awop-control-plane/src/request_initial_plan_store.rs:443, :643, :700, :733, :785）。
- 報告（未検証）: 未解決: 指定 parity 資料は固定 HEAD で取得できず、Rust HEAD が実際の配布版と一致する根拠もない。既存試験のソースは実行成功の証拠ではなく、両実装の同一入力・並行競合・失効・rollback にわたる実 DB での等価性は追加試験でのみ判定できる。

## Follow-up

- 配布版の Control Plane 固定コミットと parity 資料を含む仕様リポジトリの固定コミットを提示してほしい。
