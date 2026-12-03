# port-old-map-constraints-pair 実行Summary

- Task: port-old-map-constraints-pair
- Worker: slot-2
- Attempt: 66fd99a6-e06f-45c2-a210-6d7e754821ea
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T01:47:59.812Z

## 実行結果

旧版 26d9455／81a55d6 の対象公開関数と旧試験を、Rust ソースおよび既存の比較結果と照合した。Draft の単独ファクトリは旧試験での利用が確認され、通常製品からの直接利用は確認されていない。保存・読取には Rust 側の対応処理があるが、単独 API の全エラーは未照合。ノード制約は部分的に対応し、Baseline 公開時の複数ノード循環には観測済みの差がある。

## 変更Path

- なし

## 検証

- git diff 26d9455 81a55d6 -- src/control-server/persistence/map-change-set-draft.ts src/control-server/persistence/map-constraints/nodes.ts tests/unit/awop-08-01-map-constraints.test.ts: 対象２実装と単体試験に差分なし。読み取り専用調査のため試験・実環境の再実行はしていない。

## Findings

- 報告（未検証）: 旧 Draft 公開関数は createPrismaCurrentMapVersionReader、createInMemoryMapChangeSetDraftRepository、createMapChangeSetDraftRepository。旧試験ではそれぞれ awop-08-09-c1-map-domain-e2e.test.ts:301、awop-08-05-supervisor-impact-draft.test.ts:79、awop-08-09-c0-map-change-approval-version.test.ts:78 などで使用。source-symbol-uses.tsv と historical-module-paths.tsv では通常製品からの直接呼出・入口は特定されていない。
- 報告（未検証）: Draft 保存・読取は部分対応。旧 DB 試験 awop-08-09-c0-map-change-approval-version.test.ts:55 は保存と stale 版拒否を扱う。Rust の runner_workflow_impact_review.rs:190 は草案を保存し、browser_dashboard_details.rs:202 は現行版・Project・Task に結び付けて参照する。source-database-effects.tsv は旧４組の DB 操作と同テーブル・操作の Rust SQL を記録するが、同一挙動の証明ではない。test-only-module-results.tsv は旧ストアの全エラーとの一致を未確定としている。
- 報告（未検証）: 旧インメモリ保存・読取と単独 current-version reader の API 互換性は未確認。Rust の製品処理で近い読取・保存があることだけでは、旧試験の入力検証、返値、競合時エラー、呼出境界の一致は判定できない。旧試験 awop-08-05-supervisor-impact-draft.test.ts:115,131 と awop-08-09-c1-map-domain-e2e.test.ts:301 を参照。
- 報告（未検証）: 旧ノード公開関数は validateMapNode、validateMapVersionNode、validateMapVersionNodeGraph。通常コード上の呼出元は map-node-lifecycle.ts:239,278,320 と map-node-rename-merge-split.ts:215,226,235,384。旧単体試験 awop-08-01-map-constraints.test.ts:75,105,155 と統合試験 awop-08-01-map-integrity.test.ts:43 が検査する。一方 historical-module-paths.tsv は対象モジュールへの通常入口を特定しておらず、関数の呼出元があることと製品入口から到達することは区別する。
- 報告（未検証）: validateMapNode の Project・種別・identityKey 検査、および validateMapVersionNode の状態、親・統合先の Project／Version 整合と自己参照拒否について、Rust baseline_map_publish.rs:67,279 と map_incremental_application_write.rs:53 は範囲・自己参照・canonical identity の一部を扱う。ただし旧単体試験の各不正入力と独立 API の返値・エラーの完全一致は未確認。
- 報告（未検証）: validateMapVersionNodeGraph は旧 nodes.ts:225,242,257 で重複、欠落参照、親と統合先それぞれの循環を拒否し、旧単体試験:155 で有効な親、統合先循環、欠落参照を確認する。Rust map_incremental_snapshot.rs:250 は増分適用計画で両種類の参照をまとめて探索し、欠落と循環を拒否するため、同一の単独 API とは判定できない。
- 報告（未検証）: Baseline 公開には観測済みの差がある。baseline-map-carry-forward.tsv では親または統合先の２・３ノード循環、および混合循環で旧版は 503 と未確定状態を返す一方、Rust は 200 で確定している。Rust baseline_map_publish.rs:66 は自己参照を検査するが、複数ノード循環をこの箇所では検査しない。旧単独 graph 検証は親と統合先を別々にたどるため、混合循環の差は旧単独関数そのものと旧公開処理を区別して扱う。

## Follow-up

- なし
