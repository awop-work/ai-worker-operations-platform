# review-conflict-replay-dec03i 実行Summary

- Task: review-conflict-replay-dec03i
- Worker: slot-1
- Attempt: c3dfe3d2-46cb-4d84-bf37-401ccffc4bef
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T18:32:37.809Z

## 実行結果

固定版の既存比較と実装を照合し、競合判定の適用、スナップショット、Gateの再処理、決定のDB保存を別々に整理した。指定された「旧conflict全7ソース」は固定版26d9455上では15ファイル存在し、7件の指定がないため、対象ファイルごとの完全な判定は未完了。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6; git ls-tree -r --name-only 26d9455 -- src/control-server/conflict src/control-server/persistence/conflict-decision-repository.ts: 両固定版を確認。旧conflictディレクトリには15ソースが存在する。テストや実環境操作は行っていない。

## Findings

- 報告（未検証）: 観測・決定の適用: 旧src/control-server/conflict/conflict-decision-application.ts:1066,1105,1125,1160,1207では保存済み決定と現在のsnapshotを照合し、変更・予約不足・競合を区別して拒否する。待機再開では同:1230で受領来歴を検査し、同:1255でrestore generationを確認する。Rust crates/awop-control-plane/src/receipt_conflict_snapshot.rs:316では最新のNO_CONFLICT、世代、入力と参照の一致を検査し、同:377以降で再開来歴を検査する。既存比較docs/migrations/rust/2026-11-30-parity/source-decisions-plan-session.tsv:13は、旧の受付可否4状態がRustでは通常受領不可に集約されると記録している。内部結果の完全一致とは判定できない。
- 報告（未検証）: 観測・決定と入力: 旧conflict-decision.ts:335,361は決定とsnapshotのProject・ID・hashを照合し、保存境界ではhashを再計算する。旧conflict-input.ts:781,861,872は入力検証、canonical hash、決定ID生成を担い、旧conflict-decision-application.ts:245,246とconflict-snapshot.ts:284,695から使われる。Rust request_initial_plan_conflict.rs:38,43,152は現在入力を読みhashと決定IDを構成し、receipt_conflict_snapshot.rs:349で保存値の整合性を検査する。正常経路の対応は確認できるが、不正入力や改変された保存snapshotの全拒否結果の対照は未確認。
- 報告（未検証）: 観測・snapshot: 旧conflict-snapshot.ts:247はhashと参照の追加・欠落・revision変更を比較し、同:734はProject単位のRepeatable Readで取得する。Rust receipt_conflict_snapshot.rs:366,370は現在入力と参照を正規化して比較し、request_initial_plan_conflict.rs:38,94は入力と現在のMap・Evidenceを読みロックする。既存比較runner-state-lock-and-list.md:60は依存タスクの版の扱いに差を記録する。snapshot全フィールドや同時更新時の結果がすべて一致する根拠にはならない。
- 報告（未検証）: 観測・Gate再処理: 旧conflict-gate-control.ts:174,191,197,249は最新レビューを判定し、Gate対象ではcreateOrUpdateを呼ぶ。既存比較human-gate-transitions.md:14は、同一レビューの未決Gateで旧版が理由・担当を更新し版を進め、閉じたGateは競合すると記録している。Rust request_specification_conflict_gate.rs:71,89は識別情報が一致する既存行を状態・担当・版の確認や更新なしで成功扱いとする。したがって再評価時の保存処理に差がある。既存記録はHTTP経由の再現と影響件数を未確認としている。
- 報告（未検証）: 観測・Gate再提出は上記の仕様競合再処理とは別: human-gate-transitions.md:3とhuman-gate-transitions.tsv:12によれば、専用DBを使った既存比較では証拠付き再提出と同版再送の409 VERSION_CONFLICTが一致した。35操作中34操作が一致し、残る1件は承認要求のUTF-8 BOMによる差。Rust human_gate_resubmit.rs:163,175,179は状態と期待版を検査する。この結果を仕様競合Gateの再評価の一致に拡張できない。
- 報告（未検証）: 観測・決定のDB保存: 旧persistence/conflict-decision-repository.ts:350,365,381はSerializable transactionとgeneration fenceの下で決定・snapshotを保存し、同:410,429,444はProjectを限定してID、snapshot、一覧を読む。Rust request_initial_plan_conflict.rs:80,134,160は初期計画でNO_CONFLICTを保存し、同:182では重複IDのProject・Task・hash・世代・結果を照合する。receipt_conflict_snapshot.rs:270は割当再検証時に既存NO_CONFLICTから新たな行を作る。これらは製品経路上の対応であり、旧repositoryの全結果種別、重複・異常行・読戻しの挙動の一致は未確定。
- 報告（未検証）: 観測・比較済みの個別判定: conflict-expectations.tsv:2には物理重複で判定自体は一致する一方、7入力対でconflicts、1入力対でevidenceに差があると記録される。意味影響の同表の30入力対は公開項目一致だが、semantic-conflict-conditions.tsvには対象scopeやU+0085の条件で判定差、文字列順序差も記録されている。比較対象と入力集合を限定して読む必要がある。

## Follow-up

- 固定版26d9455のconflict内15ファイルのうち、対象とする7ファイルを指定するか、15ファイルすべてを対象とするか確定してほしい。
- 完全な比較には、保存済み決定の各結果種別と不正snapshot・世代失効・重複IDに対する両版の製品入口、入力、応答、保存行の対応結果が必要。Gate再評価については同一レビューの既存OPEN／終了済みGateと担当変更を入力とし、両版の応答、理由、担当、版の結果が必要。現時点で実環境操作は対象外。
