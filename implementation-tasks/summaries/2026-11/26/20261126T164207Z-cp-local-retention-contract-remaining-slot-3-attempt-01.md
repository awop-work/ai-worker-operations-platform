# cp-local-retention-contract-remaining 実行Summary

- Task: cp-local-retention-contract-remaining
- Worker: slot-3
- Attempt: 30c373b2-a097-4b23-9164-6aa70f64cbb8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-26T16:42:07.890Z

## 実行結果

通常添付保持のTS・Rust公開処理と時刻の記録先を確認した。実際の本番呼び出し経路と、全有効参照の解消時刻を確定できる現行Sourceは、指定された読取範囲では確認できなかった。旧版との差として再現可能な挙動の不一致は特定していない。

## 変更Path

- なし

## 検証

- git diff 26d945574c212d03804845a25b5774eaf7e9a23f -- src/control-server/persistence/artifact-lifecycle/retention.ts src/control-server/persistence/artifact-cleanup-repository.ts src/control-server/persistence/artifact-repository.ts: 差分なし。指定の旧版をTS比較基準として確認した。テストやDB接続は実行していない。

## Findings

- 報告（未検証）: 観察: 要件はTask終端と最後の有効参照解消の遅い方を起点とし、60日目に削除予定、90日目に参照を再確認して削除する。参照復帰時は予定を解除し、失敗時は翌日再試行する（ai-worker-operations-platform/requirements/09-interface-and-artifacts.md:212）。
- 報告（未検証）: 観察: TSの公開Repositoryは planDeletion、cancelDeletion、retryDeletion、deleteBody を公開し、cleanup lifecycleへ接続している（src/control-server/persistence/artifact-repository.ts:255、src/control-server/persistence/artifact-cleanup-repository.ts:68）。読取範囲内の旧版検索では、これらを呼ぶ本番側の呼び出し箇所を確認できなかった。範囲外のproduction compositionは未確認であり、本番で未接続とは断定できない。
- 報告（未検証）: 観察: Rustは plan_deletion、cancel_deletion、retry_deletion、begin_deletion、delete_body を公開する（crates/awop-control-plane/src/artifact_retention.rs:128）。TSと同様、初回の保持起点は呼び出し元から受け取り、既存の記録があればそれを優先し、ATTACHEDで参照が戻れば記録を消す。PENDING_DELETIONでの有効参照復帰は別のcancel操作を要する。Rustの削除は試行記録と本体削除を別の公開操作に分け、後者では最新の参照事実と試行versionを要求する（同:169、同:224、同:328）。このAPI形状の差だけから本番挙動の不一致は判断できない。
- 報告（未検証）: 観察: Rustの artifact_recovery::run は未コミットの添付投入に伴うcleanup recoveryを対象とし、通常保持の候補選択ではない（crates/awop-control-plane/src/artifact_recovery.rs:1、同:51、同:271）。通常保持の実行元は指定範囲では未確認。
- 報告（未検証）: 観察: ArtifactMetadata.referenceReleasedAt は保持起点の永続記録として存在し、Task.completedAt と TaskStateHistory.createdAt は終端時刻の候補となる記録である（prisma/models/map-artifact-audit.prisma:190、prisma/models/task-workflow.prisma:42、同:105）。EvidenceにはArtifactへの参照と作成時刻があるが、同モデルには参照解消時刻がない（prisma/models/map-artifact-audit.prisma:243）。これらだけでは最後の有効参照解消時刻を証明できない。
- 報告（未検証）: 提案: 既存の referenceReleasedAt が信頼できる場合はそれを使い、未記録の場合は参照更新境界と各参照種別の履歴を確認するまで時刻を推定して削除計画を開始しない。Task.completedAt、Evidence.createdAt、現在時刻だけを最後の参照解消時刻として扱う根拠は確認できていない。

## Follow-up

- 実際のTS本番入口とRust production wiringを確定するため、対象compositionおよび通常保持ジョブの読取範囲を指定する。
- 未記録Artifactの保持起点を安全に導出できるか判断するため、Task、Human Gate、Decision、Release Evidenceの有効参照定義と、その解除・履歴の所有Sourceを指定する。
