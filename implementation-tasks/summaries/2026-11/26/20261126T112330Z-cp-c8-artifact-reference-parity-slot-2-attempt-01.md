# cp-c8-artifact-reference-parity 実行Summary

- Task: cp-c8-artifact-reference-parity
- Worker: slot-2
- Attempt: 655518b6-5c95-4b8c-a524-b3766e83ac9c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-26T11:23:30.555Z

## 実行結果

通常添付の最終参照消失時刻は、現行DB Schemaと旧版TypeScriptの調査範囲内の呼出しからは確定できない。既存の保持関数と監査は変更していない。

## 変更Path

- なし

## 検証

- git grep（旧版 26d945574c212d03804845a25b5774eaf7e9a23f の src/control-server および tests/integration）と現行Schema・Rustソースの静的調査: 完了。読み取り専用のレビューであり、テストやDB操作は実行していない。

## Findings

- 報告（未検証）: 【要件】requirements/09-interface-and-artifacts.md:212 は、関連Taskの終端とTask、Human Gate、Decision、Release Evidence等の有効参照消失の遅い方を保持起点とし、60日目の削除予定化、90日目の参照再確認と削除、猶予中の参照復活時の予定解除を求める。
- 報告（未検証）: 【旧版の入口】旧版 src/control-server/persistence/artifact-lifecycle/retention.ts:41 の planDeletion と同:435 の deleteBody は、artifact-cleanup-repository.ts:68 と artifact-repository.ts:261 を通じて公開される。指定された旧版の src/control-server と tests/integration 内の呼出し検索では、実際の呼出しは tests/integration/awop-09-08-artifact-storage.test.ts:779 等のテストに限られ、運用入口や参照状態を計算する呼出しは確認できなかった。この結論は指定された調査範囲に限る。
- 報告（未検証）: 【旧版の時刻】旧版 artifact-lifecycle/retention.ts:93-143 は、呼出し側が渡す taskTerminal、hasActiveReference、referenceReleasedAt を使用する。未終端または参照ありなら保存済み時刻をクリアし、参照なしの場合は初回に渡された時刻を検証して artifact_metadata.reference_released_at に保存する。呼出し側が実際の参照消失時刻を導出する仕組みは、この調査範囲では確認できない。テストは時刻と真偽値を直接与えている（tests/integration/awop-09-08-artifact-storage.test.ts:1243-1284）。
- 報告（未検証）: 【現行の保存先と限界】prisma/models/map-artifact-audit.prisma:172-202 はTask・Executionへの所属と保持処理が保存する referenceReleasedAt を持ち、同:243-265 は Evidence.artifactId と status を持つ。一方、これらだけから全種類の有効参照の完全な集合と最終解除時刻は確定できない。prisma/models/task-workflow.prisma:19-42,105-114 にはTaskの completedAt と状態履歴があるが、参照解除時刻そのものではない。Human Gateの reason はJSON（同:328-338）、ConflictDecisionの evidence と inputSnapshot もJSON（prisma/models/conflict-decision.prisma:1-16）であり、その存在だけで参照の有効性や解除時刻を決める根拠にはならない。
- 報告（未検証）: 【Rustの境界】crates/awop-control-plane/src/artifact_retention.rs:22-29 は参照更新の境界を保持した呼出し側に状態と時刻の判定を要求し、同:128-176 はその値または保存済み時刻を使用する。指定されたRustソース内では、保持関数の呼出しは同ファイルのテストで確認でき、実運用の参照判定・呼出しは確認できなかった。
- 報告（未検証）: 【提案】保存済み通常添付を保護する最小範囲は、全有効参照の不存在と正しい保持起点を証明できない添付について、保持起点を推測して削除予定化・本体削除しないこと。既に予定化・失敗状態にある添付も、参照の再確認ができなければ削除・再試行を進めない。これは安全な暫定範囲であり、要件どおりの自動削除の完成を意味しない。
- 報告（未検証）: 【未確定の実装要件】Task、Human Gate、Decision、Release Evidence等について、どの記録がいつまで有効参照か、解除・再参照をどこで永続化し既存データをどう扱うか、Task終端時刻をどう確定するか、参照更新と予定解除・削除再確認をどの共通Transaction境界で競合なく行うかの決定と根拠が必要。既存の referenceReleasedAt は保持処理が呼出し側から受け取って保存した値であり、未設定の場合に失われた履歴を復元するものではない。

## Follow-up

- なし
