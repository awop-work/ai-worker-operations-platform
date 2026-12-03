# review-task-plan-storage-dec03h 実行Summary

- Task: review-task-plan-storage-dec03h
- Worker: slot-1
- Attempt: 3cc44268-fed8-4aa5-8b9a-89eb1c02d8dc
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T18:10:55.735Z

## 実行結果

固定版 26d9455 の対象3ファイルと旧呼出し元、固定版 81a55d6 の関連Rust実装、既存比較記録を照合した。初回計画の一部には一致した実測がある一方、タイトル、表示名保存、保存済みグラフの再利用に具体的な差がある。関数単位で網羅的な同等性は確認されていない。

## 変更Path

- なし

## 検証

- 固定版の git show・git grep と既存比較記録の読取り: 読取りのみ実施。テスト、DB操作、外部接続、ファイル変更は実施していない。既存記録に記載されたDB比較は過去の結果であり、今回の再実行結果ではない。

## Findings

- 報告（未検証）: 【保存入力・差】旧 task-plan-repository-input.ts:338 parseTitle、:716 parseTask、:769 parsePlanInput は task-plan-repository.ts:180 の作成処理から呼ばれる。Rust側の初回提案変換は request_initial_plan_graph.rs:84 text、:97 plan_input_from_proposal。既存記録 initial-plan-graph-and-title.md によると、目標先頭の U+0085 は旧受理・Rust 409、明示タイトル途中のタブまたは改行は旧拒否・Rust保存、目標中の連続タブは正規化後の空白数が異なる。比較条件と保存結果は initial-plan-graph-inputs.tsv。
- 報告（未検証）: 【保存入力・一致と残差】同じ parsePlanInput／parseTask に関わる依存グラフ15条件は、受理可否と計画・タスク・依存辺などの保存結果が一致したと initial-plan-graph-and-title.md に記録されている。これは全入力の一致を意味しない。isPlainRecord:228、readDataProperty:250、readExactInput:266、parseIdentifier:294、parseTaskIdentifier:312、parseProjectContext:323、parseRequiredTaskArtifacts:473、parseDate:504 と内部の scope・revision・status・dependency 検査は、旧呼出しや選択された旧テストの実行記録はあるが、Rustとの関数別全分岐比較は未検証。対象ごとに同じ境界値・不正入力を旧製品入口とRust配送入口に与え、受理後の値とエラーを照合すれば解消できる。資料は source-symbol-uses.tsv と remaining-sources-selected-old-cases.tsv。
- 報告（未検証）: 【読取入力・未検証】旧 parseStandaloneTaskInput:727 は task-plan-repository.ts:213 の単独タスク作成、parsePlanReadInput:864 は同:244 の計画読取、parsePlanRequestReadInput:942 は同:296 の最新計画読取、parseTaskReadInput:959 は同:276 のタスク読取で使われる。Rust request_plan_read.rs:212 read_plan、:251 current は公開計画読取の対応経路だが、これら旧内部DTOの各入力形態と単独タスク作成の対応関係は確認できていない。各旧製品呼出しから実際に到達する入力を特定し、project/request/contract条件と不正入力の結果を比較する必要がある。
- 報告（未検証）: 【読取変換・限定的一致】旧 task-plan-repository-mapping.ts:329 mapTaskRow、:398 mapPlanRow は旧 task-plan-repository.ts:253,286,305 と storage.ts:822,1082,1351 で使用される。Rust request_plan_read.rs:112 tasks、:212 read_plan、:251 current が公開計画の読取・組立てを担う。task-plan-review.md と task-plan-read.tsv は同一保存状態のGET 34条件でHTTPステータスと本文全体の一致を記録し、状態・種別・並び順・タイトル等を含む。これは公開応答の比較であり、内部record全項目の一致を証明しない。
- 報告（未検証）: 【読取変換・未検証】mapping.ts の cloneDate:180、parsePersistedIdentifier:196、mapPersistedScope:224、sameExecutionScope:232、parsePersistedPlanStatus:257、parsePersistedInt:264、scopeDigest:276、toInputJsonValue:289 と内部の persisted date/text/project/kind 検査、mapTaskRepositoryRow:299 は、旧利用箇所が source-symbol-uses.tsv に記録されているが、個々の異常保存値、日時・scope・digest・JSON変換の網羅比較はない。旧とRustで同じ保存行を読み、正常値と破損値の戻り値・失敗を比較する必要がある。
- 報告（未検証）: 【保存SQL・一致】旧 storage.ts:929 persistPlan、内部 persistTask:687、persistTaskGroup:562、readTaskDependencyRows:415 は task-plan-repository.ts:187 のトランザクションから到達する。Rust runner_conversation_delivery.rs:329-337 は request_initial_plan_store.rs:20 write_graph、:259 write_task、:188 enqueue_graph を呼ぶ。initial-plan-graph-and-title.md は依存グラフ15条件とキュー上限等26条件の受理・保存結果を記録し、影響・証跡の30条件も一致とする。source-database-effects.tsv に旧 storage の12組のテーブル・操作に対応するRust SQLが記載されているが、SQLの存在だけでは全列や競合時の同等性を意味しない。
- 報告（未検証）: 【保存SQL・差】旧 storage.ts:620 produceTaskGroupDisplayBinding は :651 で表示名を保存する。Rust request_initial_plan_store.rs:49 はグループを挿入するが、初回計画の比較では表示名行が作成されず、画面にグループIDが表示された。旧作成では表示名が表示された。根拠は initial-plan-task-group-display.md と initial-plan-stored-rows.tsv。差の確認範囲は初回計画に限る。
- 報告（未検証）: 【保存済みグラフ・差】旧 storage.ts:929 persistPlan の既存計画再利用部分と Rust request_initial_plan_store.rs:79 reuse_graph を対象にした initial-plan-retained-graph-replay.tsv の23条件では、一方のタスクだけグループ紐付けを空にすると旧は受理し、Rustは409を返した。他の多くの条件は同じ受理・拒否だった。initial-plan-graph-and-title.md は別承認内容での再利用、同内容候補が複数ある場合、別トランザクションによる同時キュー枠取得を未検証としている。
- 報告（未検証）: 【保存・読取の残差】旧 storage.ts の rethrowWrite:96、rethrowRead:118、readPlanRow:354、readLatestPlanRow:369、readTaskRow:400、resolvePersistedTaskGraph:825、persistStandaloneTask:1364 と、内部の readRequest:139、readApprovedVersion:166、scope検査:291,311、latestRevision:333、task group検査:459,497 は、旧 repository.ts:187-312 等からの利用は確認できる。Rust側で各内部APIに一対一の実装があるとは判断できず、単独タスク保存、保存済みグラフ読取、エラー変換、認可・版競合・並行実行を関数ごとに網羅比較した証拠もない。到達可能な製品経路を特定し、同じDB状態と競合条件で結果・全関連行・ロールバックを比較する必要がある。
- 報告（未検証）: 【資料の限界】source-behavior-index.tsv は対象3ファイルをいずれも「挙動は部分照合」とする。remaining-sources-selected-old-cases.tsv の関数実行回数は旧テストの到達証拠であり、Rustとの一致証拠ではない。固定版間で対象3ファイルに差分はなかったため、旧関数位置は 26d9455 を基準に示した。

## Follow-up

- 残差を解消する場合は、対象ごとに旧製品の到達可能な呼出しとRustの対応入口を確定し、既存比較にない入力、保存済み異常値、単独タスク保存、再利用と並行競合を同一条件で比較する。
