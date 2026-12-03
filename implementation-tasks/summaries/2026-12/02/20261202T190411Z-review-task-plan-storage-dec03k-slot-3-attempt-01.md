# review-task-plan-storage-dec03k 実行Summary

- Task: review-task-plan-storage-dec03k
- Worker: slot-3
- Attempt: e5af23af-c8b5-4e4d-8d0b-435859002402
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T19:04:11.764Z

## 実行結果

固定コミット旧版26d9455とRust版81a55d6、および指定のローカル比較資料を読み取り専用で照合した。通常の読取・初回計画保存には一致する証拠がある一方、タイトル、表示名、保存済みグラフ再配送には差がある。同時投入と内部APIの任意引数は比較結果が不足しており、対象6ソースの全機能について移植判定を完了するには至っていない。

## 変更Path

- なし

## 検証

- git show / git grep at 26d9455 and 81a55d6; read local parity evidence: 両コミットの存在と対象実装を確認。比較資料はローカル作業ツリーの既存記録として参照した。テストやDB操作は実行していない。

## Findings

- 報告（未検証）: 【読取・入力・マッピング】task-plan-read.tsvの34条件では本文全体とHTTPが一致し、読取前後の計画・対象タスクも同一だった。対象は状態、待機理由、タイトル・概要の境界、担当者、2タスクの順序であり、任意の保存行すべての一致を示すものではない。旧task-plan-repository-mapping.ts:94–161,329–428は保存行を選択・検証して変換し、input.ts:338–364はタイトルを検証する。initial-plan-graph-and-title.mdとinitial-plan-graph-inputs.tsvでは、先頭U+0085の目標は旧が受理・Rustが409、明示タイトル中のタブまたは改行は旧が保存前に拒否・Rustが保存、連続タブ由来のタイトルも異なる。表示名も旧30条件で各1行、Rustは受理31条件で各0行。判定は、試験済み読取条件は一致、タイトル入力と表示名保存は差あり。
- 報告（未検証）: 【保存・採番・再利用】旧task-plan-repository-storage.ts:333–351,929–970,1099–1139はProject行をロックし、未指定revisionNumberを同一Requestの最大値＋1として保存する。旧DB結合試験tests/integration/awop-03-06-task-plan-task-scope.test.ts:348–393は、戻り値のPLANNING・Task READY等と保存された承認版・revisionNumber=1を確認するが、同時採番の証明ではない。初回グラフ15条件は受理可否と主要保存行が一致し、既存グラフの再配送23条件のうち、片方のTaskだけGroup紐付けを外した場合は旧ACCEPTED、Rust 409だった（initial-plan-graph-and-title.md、initial-plan-retained-graph-replay.tsv）。task-plan-repository.ts:173–200、storage.ts:971–978,1364–1408およびinput.ts:35–78,769–860にある明示revisionNumber、rejectExisting、単独createTask、contractVersionId override、createdAt、任意factoryなどは、引用した配送比較の入力範囲からは移植一致を判定できない。固定ID factoryの旧DB試験は存在するため、それ自体を未テストとは扱わない。
- 報告（未検証）: 【投入・競合】task-plan-workflow-admission.ts:135–222はRequest・Membership・Generationを再確認し、影響を全件保存後に競合判定し、Taskごとに投入する。initial-plan-admission-cases.tsvの上限4条件では読取Task 1〜4件を両版が受理、5〜7件を拒否し、拒否時の対象行は0件だった。旧配送経路はrequest-plan-control.ts:2564–2573でRequestのFOR UPDATE等の後、storage.ts:943でProjectをロックし、queue-repository-operations.ts:556–585で採番用Projectおよびサービス上限用Generationをロックする。旧の配送取引と通常repository取引はそれぞれrequest-conversation-operation-repository.ts:421–424、task-plan-repository.ts:159–170で分離レベルを明示せず、DB設定に依存する。Rustはrunner_conversation_delivery.rs:92–110,191–212,329–337とrunner_revocation.rs:10–15でSERIALIZABLE取引、Project→Commandの順にロックし、request_initial_plan_store.rs:188–255でGenerationをFOR UPDATE NOWAITして一括容量予約・採番する。認証時のロックを含む全体順序や異なる経路間の競合結果は未確定であり、既存比較は別取引の同時枠取得を対象外としている。NOWAITや直列化失敗による結果差はコード上の調査対象であり、実際の不具合としては未確認。

## Follow-up

- 既存比較で未実施の同時投入について、同一Projectと異なるProjectで最後のサービス枠を競合させ、成功・失敗、再試行、保存行、採番を両版で比較する。旧DBの実際の分離レベルと、認証・配送開始時を含む全ロック順も確認する。
- 明示revisionNumber、rejectExisting、単独createTask、contractVersionId override、createdAtおよび任意構成の製品呼出有無を特定し、必要な機能単位だけを既存試験と比較する。scope-inclusion.ts:268,1097–1154の正規化・包含についても既存単体試験の各条件とRust側の対応を個別に照合する。既に確認された読取・グラフ・容量条件は再実行しない。
