# review-plan-admission-two-sources-dec03al 実行Summary

- Task: review-plan-admission-two-sources-dec03al
- Worker: slot-2
- Attempt: 369f7558-f9e0-4a12-aee5-7b15bdba0347
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T09:29:02.241Z

## 実行結果

固定版 旧 26d9455 と Rust 81a55d6 の通常経路を照合した。既存資料には再送と失敗時の保存結果の実測があるが、全条件での同等性は確定していない。

| 旧ソース | 旧通常呼出元 | Rust通常入口 | 既存表の測定行 | 残る具体的条件 |
|---|---|---|---|---|
| `src/control-server/persistence/task-plan-workflow-admission.ts` | `task-plan-repository.ts:168–197` が取引を開始し、`task-plan-repository-storage.ts:1087,1352` が既存グラフ再利用時と新規保存時に同じ transaction を渡す。Admission は影響、競合、キュー、判断を扱う。 | `crates/awop-control-plane/src/runner_conversation_delivery.rs:92–110,329–337` の会話結果配送で、同一取引内に検証、グラフ再利用または作成、競合確認、キュー登録を行う。 | `remaining-sources-selected-old-cases.tsv:77` は旧単体テストの Group 作成・子紐付け・同一取引・再送を記録。`initial-plan-admission-cases.tsv` の26条件では拒否18条件で計画・Group・Task・Queue・Impactが0件。`initial-plan-retained-graph-replay.tsv` の23条件では、受理記録ありの1条件は両版重複、記録を除いた22条件では旧9・Rust8が受理。子1件のGroup紐付け欠落時は旧受理、Rust 409。 | 別承認内容による既存グラフ再利用、同内容の候補が複数ある場合の選択、別取引が同時にキュー枠を取る場合の最終保存状態は未測定。別接続から2計画を同時配送した最終状態も未判定。旧単体テストの同一取引の確認だけではRustの全失敗時の原子性を証明できない。 |
| `src/control-server/task-contract/scope-inclusion.ts` | `task-plan-repository-storage.ts:298,319` が計画・タスクの包含を評価し、同保存経路で利用する。 | 同じ配送入口から `request_initial_plan_proof.rs` の検証と `request_initial_plan_graph.rs:97–243` のグラフ生成を経由する。初期計画では承認された context の scope を各タスクに設定する。汎用包含関数全体の一対一の移植を意味しない。 | `remaining-sources-selected-old-cases.tsv:82` は同じ旧単体テストで包含関数が呼ばれたことを記録。`initial-plan-stored-rows.tsv` の依存関係15計画では、受理可否とタスクの範囲・所属を含む保存結果が一致し、初回結果の再送6条件は両版とも重複扱い。`plan-forbidden-paths-from-draft.tsv` などでは初期計画の範囲比較も測定済み。 | 上記6条件の再送は受付記録がある場合であり、包含条件を変えた別承認による保存済みグラフ再利用や、その失敗後の全保存行は未確認。汎用包含の実装・探索命令生成、子タスク提案、評価入力の未比較分岐も残る。探索後続では重複パスの受理差と6条件の保存順・scope_digest差が既に観測されている。 |

実測の範囲と手順は `docs/migrations/rust/2026-11-30-parity/initial-plan-graph-and-title.md`、`source-decisions-plan-and-explore.tsv:8–9`、`plan-reads-and-explore-followups.md` に記載されている。旧配送はサービス直接呼出し、Rustは配送HTTPである。

## 変更Path

- なし

## 検証

- git show / git grep 26d9455, 81a55d6 と指定 parity 資料の読み取り: 読み取り照合を実施。新たな実行試験は行っていない。

## Findings

- 報告（未検証）: 確認済みの再送でも、受理記録を失い子タスクのGroup紐付けが欠けた条件は旧版とRust版で受理結果が異なる。
- 報告（未検証）: 既存測定は対象ソース全体の等価性や、並行配送・別承認時の失敗後の保存状態を証明しない。

## Follow-up

- なし
