# port-backup-lifecycle-v2 実行Summary

- Task: port-backup-lifecycle-v2
- Worker: slot-1
- Attempt: 414b9af2-5341-4916-a895-806831dcc856
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T01:51:45.605Z

## 実行結果

指定された4ファイルはArtifactの保存・保持・削除・異常後の回復を担う。ローカルバックアップ世代そのものの実装ではないため、両者を同一視せず部分照合とした。既存試験の成功は確認できたが、操作ごとの新旧同一入力・保存状態の完全一致までは確認できていない。

## 変更Path

- なし

## 検証

- 既存のparity資料を参照: 新規試験環境・DB・ネットワークは使用していない。legacy-suite-results.tsvでは旧Artifact保存の単体31件、DB結合19件が成功、失敗・skipとも0。native-test-registration.tsvではRustの保持・再試行・中断回復のignore試験3件と旧ボリューム互換試験が成功と記録されている。

## Findings

- 報告（未検証）: 観察: 旧実サービスへの接続は、src/app/api/runner/v1/commands/claim/route.ts:9 → src/control-server/runner-transport/task-transport.ts:95 → src/control-server/persistence/artifact-repository.ts:204, 213, 237 → 対象4ファイルというimport経路が記録されている。これは到達可能な参照経路であり、claimごとに全操作が実行される証拠ではない（specのdocs/migrations/rust/2026-11-30-parity/source-test-evidence.tsv:288）。
- 報告（未検証）: 観察・準備と確定: 旧storage.ts:114, 196は作成と暗号化保存、cleanup-state.ts:202, 311は補償・STAGING記録を準備し、persistence.ts:64はロック、quota、メタデータと回復記録のDB操作を提供する。Rustの対応候補はcrates/awop-control-plane/src/runner_artifact_ingress.rs:162, 206, 265のstage・attach・record。旧直接試験はtests/load/synthetic-load.test.ts:124のpersistence利用で、storage自体の直接試験は台帳上0件。旧とRustの処理分割は異なり、保存行の全項目の一致は未確認。
- 報告（未検証）: 観察・保持と削除: 旧retention.ts:41, 191, 340, 435は計画・取消・再試行・本文削除、cleanup-state.ts:126は保存状態の不変条件を検査する。Rustのartifact_retention.rs:185, 311, 393, 484に対応操作がある。Rustの保持計画・参照復元、失敗後再試行の各既存試験は成功と記録されるが、同一入力での新旧比較結果ではない。旧retention factoryの直接試験は台帳上0件。
- 報告（未検証）: 観察・異常後再開: 旧cleanup-state.ts:39, 73はSTAGING、COMMITTED、DELETE_FAILED、PENDING、COMPLETEDと各記録の条件を定義し、recovery.tsから利用される。Rustのartifact_recovery.rs:51, 72, 271とartifact_retention.rs:626が候補の回復処理で、main.rs:345からworkerが起動される。Rustの中断処理・本文欠落時の回復試験は成功と記録される。旧の全状態遷移・監査とRustの完全な同値性は未確認。
- 報告（未検証）: 観察・既存互換試験: specのdocs/migrations/rust/2026-11-30-parity/test-executions.mdは、旧TSとRustの暗号化Artifactボリュームを双方向に読み戻せたと記録する。これはボリューム形式の互換性であり、保持・削除の全状態遷移の一致を意味しない。
- 報告（未検証）: 未解決: タスク目標はローカルバックアップの準備・確定・保持・削除を指定する一方、対象4ファイルはArtifact lifecycleである。バックアップ世代についてはbackup_generation.rs:383の既存試験とbackup_local_test.rs:41, 277の復元試験が成功と記録されるが、対象4ファイルからバックアップ各操作への対応や保存状態の完全な照合は確立できなかった。

## Follow-up

- 対象をArtifact lifecycleの照合として完了するか、バックアップ世代の旧公開関数・保存状態を含めて照合するか、対象範囲を確定する。
