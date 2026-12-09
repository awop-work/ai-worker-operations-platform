# review-g2-initial-plan-legacy-dependency-graph 実行Summary

- Task: review-g2-initial-plan-legacy-dependency-graph
- Worker: slot-1
- Attempt: 1c9b6452-f640-430c-802d-2175878558c0
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-07T05:11:32.625Z

## 実行結果

旧版の直接呼出し試験と製品の結果受信を照合した。直接呼出しでのID省略・並べ替えの再利用は、同一Runner結果の再送を示すものではない。現時点でRustの安全側のID照合を変更する根拠はなく、旧版で実際に保存された複数Taskのグラフと適用済み結果を引き継ぐ試験を提案する。

## 変更Path

- なし

## 検証

- ソースおよび既存検証記録の読み取り: 指定範囲を静的に照合した。契約に従い、試験実行、DB操作、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 観測事実: 旧版の tests/integration/awop-09-21-c2/request-plan-control.test.ts:405, :500, :582 では、複数TaskのPlanを createInitialTaskPlan へ直接渡す。historical duplicate IDsは、属性が同じ2 Taskの一方だけに依存辺がある状態を作り、両TaskのIDを省略した提案および並べ替えた提案をREPLAY、辺を変えた提案を競合として検証する。この呼出しには結果受信時のrestoreGenerationやtransactionがない。
- 報告（未検証）: 観測事実: src/control-server/request/request-plan-control.ts:707, :760, :1802, :2643 によると、旧版も省略IDを入力順から生成し、依存先は提案で明示されたIDに限る。一方、直接呼出しの既存Plan照合は省略IDのTaskを属性と依存グラフで対応付けられる。製品の結果受信はoperationId・restoreGeneration・transactionを渡してworkflowSourceを有効にし、この直接呼出し用の早期REPLAY経路を使わない。永続化側 src/control-server/persistence/task-plan-repository-storage.ts:1028 では生成後のIDとTask属性・依存辺を照合し、不一致は競合になる。
- 報告（未検証）: 観測事実: Rustの crates/awop-control-plane/src/request_initial_plan_graph.rs:60, :130, :146 は旧版と同じ入力形式のSHA-256から、省略Plan IDにはoperationId、省略Task IDには入力indexを用いてIDを生成する。依存先は提案で明示されたTask IDに限定し、重複ID、未知の依存先、循環を拒否する。したがってIDを省略したTask自体を依存先として参照する想定は置けない。
- 報告（未検証）: 観測事実: crates/awop-control-plane/src/runner_conversation_delivery.rs:259, :291, :383 はCommandとRunner・Session・世代を照合し、適用済みの同一結果をグラフ再照合より前にDUPLICATEとする。結果JSONの配列順は同一性に含まれるため、Taskを並べ替えた結果は同一結果の再送ではない。新たな結果として既存Planに到達した場合、crates/awop-control-plane/src/request_initial_plan_store.rs:98 はTask ID、内容、依存辺、各TaskのQueue世代とImpactを照合し、一致しなければ競合とする。
- 報告（未検証）: 観測事実: Rustの同store.rs:20, :80, :207 はPlan・Group・Task・依存辺を保存し、各TaskをQueueへ登録する。既存記録 implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-21-C2/20261207T050102Z-coordinator-rust-initial-plan-race.md:12 は、単一Taskの結果競合でACCEPTED、同一結果のDUPLICATE、変更結果の競合と各行1件を確認している。同記録:21はID生成や不正グラフの単体検証を報告するが、旧版由来の複数Task・依存辺の引継ぎは確認していない。対応するRust DB fixtureは request_initial_plan_store.rs:603 の単一Taskである。
- 報告（未検証）: 提案: 置換試験では旧版の通常結果受信で、明示IDを持つ先行Taskとそれに依存するID省略Taskを含む複数Task Planを作成し、Plan・Group・Task ID・依存辺・Queue世代・適用済み結果を記録する。同じ保存状態をRustに引き継ぎ、元と同じ結果を通常受信させてDUPLICATEと各行・辺の不変を確認する。これにより、旧版の直接呼出しだけで観測されたID省略照合を、製品で到達可能な引継ぎ条件に置き換えられる。
- 報告（未検証）: 未解決: 適用済み結果がない一方で複数Task Plan、Queue、Impactだけが旧製品で正常に永続化された状態、または別の正当なCommandが同じPlan IDを再利用する状態が存在するかは、指定範囲の証拠だけでは確定できない。旧版の結果受信はPlan作成をtransactionに結び付けるため、そのような状態を仮定したRustのreuse_graph成功試験は必須条件とせず、実在する生成経路と保存形式が示された場合に限り追加する。

## Follow-up

- 隔離された専用DBで、旧版の通常結果受信から作られた複数Task・依存辺・Queue・適用済み結果をRustへ引き継ぐ試験を実施する。
- 適用済み結果を伴わない既存Planの正当な生成経路が判明した場合のみ、その保存状態を再現し、Rustの既存Plan照合を追加検証する。
