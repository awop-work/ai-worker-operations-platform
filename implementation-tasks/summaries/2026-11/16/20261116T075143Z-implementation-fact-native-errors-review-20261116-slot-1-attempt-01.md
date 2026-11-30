# implementation-fact-native-errors-review-20261116 実行Summary

- Task: implementation-fact-native-errors-review-20261116
- Worker: slot-1
- Attempt: 8cc16949-d8a8-4ffa-8229-9a0266575d02
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-16T07:51:43.236Z

## 実行結果

未適用の候補パッチを現行実装と照合した。Task lifecycleやtransaction処理の変更は見当たらないが、Errorの公開メタデータは変わる。追加された直接Writerのテストはproduction経路のAssignee拒否を検証していない。

## 変更Path

- なし

## 検証

- 候補パッチ、指定された実装・テスト・要件の静的確認: 実施。依頼の制約に従い、パッチ適用、テスト実行、DBアクセスは行っていない。

## Findings

- 報告（未検証）: 観測した互換性の変化: src/control-server/task-assignment/implementation-done-fact-repository.ts:94 の現行ErrorはnameがImplementationDoneFactRepositoryErrorで、codeとfieldを直接持つ。候補はnameがErrorとなり、fieldを直接持たずcauseに設定し、WeakMapから取得する。codeとメッセージ文字列は維持される。発行済みオブジェクトだけを識別する性質は維持されるが、旧型・factory・判定関数のexportは削除される。直接fieldやnameを参照する利用者には観測可能な変更となる。
- 報告（未検証）: 観測した入力・Web分類: 入力検証順序と各fail呼び出しのcode、field、メッセージはパッチ上変更されない。productionの分類もWeakMapのcode・fieldを使用する形に置き換わり、通常の発行済みErrorについては現行の対応を維持する。直接Writerの場合、src/control-server/workflow/integration-confirmation-web-operation.ts:625 はError自身のcodeを読むため、候補がcodeを残すことでAssignee競合をACCESS_DENIED／actorUserIdに変換できる。
- 報告（未検証）: テスト上の重要な限界: 候補の直接Writerテストはproduction compositionを通らない。現行のsrc/control-server/workflow/integration-confirmation-production-composition.ts:479にはASSIGNEE_CONFLICTのcaseがなく、production Writerでは既にUNAVAILABLEへ変換される。これは候補による新規回帰ではないが、追加テストの成功をproductionでのACCESS_DENIED維持の根拠にはできない。production境界の期待値を明示して検証する必要がある。
- 報告（未検証）: lifecycleとtransaction: src/control-server/task-assignment/implementation-done-fact-repository.ts:588ではAssigneeとversionを確認し、629行以降でExecutionを再照合する。701行以降の条件付き更新、transaction-boundなREVIEW／DONE遷移、履歴、Audit append、および870行以降のSerializable競合再試行は候補で変更されない。静的比較ではこれらの挙動の新規回帰は確認できない。
- 報告（未検証）: 検証上の不足: 候補のDB rollbackテストはAudit appendの代わりに即時throwするため、先行するTask更新と履歴のrollbackを確認する設計だが、実際にAuditを書いた後のrollbackは確認しない。またcompletedAtをbefore／after比較に含めず、P2034の再試行と試行上限後の分類を直接検証しない。指定TicketはAudit・Task更新・履歴失敗のrollbackと競合拒否を要求しており、該当する専用DB検証の結果は今回未確認である。

## Follow-up

- Errorのnameと直接field参照の変更が呼び出し側に許容されるか確認する。
- production compositionでのAssignee競合の期待分類を確認し、直接Writerとproductionの両経路を区別して検証する。
- 候補適用後、専用テストDBで必要なrollback・競合検証をskipなしで実行し、再試行経路とcompletedAtを含むrollbackの確認を検討する。
