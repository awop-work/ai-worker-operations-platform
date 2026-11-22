# test-case-audit2-cp-done-snapshot-and-finalizer-handoffs-2 実行Summary

- Task: test-case-audit2-cp-done-snapshot-and-finalizer-handoffs-2
- Worker: slot-2
- Attempt: ac6c7f40-c676-48a5-ac76-23ea35bab24b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:07:22.324Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を確認し、指定された36宣言すべてを判定欄に記載した。製品経路や代替テストの照合が不足するケースは未判定とした。リポジトリの変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts|562|未判定|Command再送とResult重複保存を検査するが、Mock Runnerの実行回数と実際のResult受領経路の対応、近接する代替テストの確認が不足|tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:569,617: 未判定
- CASE|tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts|640|未判定|古いExecution、Task Version、Restore GenerationのResultをreplay時に拒否する検査。実受領・状態遷移で同じ拒否が検証されるか未照合|tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:653,673,700: 未判定
- CASE|tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts|716|未判定|順序と重複の拒否はメモリ上のRunner、DBへの直接INSERT、identity helperに分かれ、実受領入口で状態更新を防ぐことはこの本体だけでは示せない。実入口の代替検証が必要|tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:721,753,786: 未判定
- CASE|tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts|801|未判定|timeoutとretry上限の判定後、Executionはテストが直接挿入する。実際の再試行入口と上限到達後の状態遷移を確認する必要がある|tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:808,830,844: 未判定
- CASE|tests/integration/awop-04-13-assigned-self-receipt.test.ts|86|残す|Adminによる割当だけでは開始せず、本人受領で一度だけExecutionとOutboxを作る。失敗すると割当時の意図しない実行や二重開始につながる|tests/integration/awop-04-13-assigned-self-receipt.test.ts:90,95,117,125; requirements/04-workflow.md:100: 残す
- CASE|tests/integration/awop-04-13-assigned-self-receipt.test.ts|130|残す|別Queue entryの高いrevisionがある状態で再検証し、FIFOを維持して受領可能とする。revision競合や順序変更で受領を妨げる故障を検出する|tests/integration/awop-04-13-assigned-self-receipt.test.ts:136,140,144: 残す
- CASE|tests/integration/awop-04-13-assigned-self-receipt.test.ts|147|残す|既に古いConflictを割当で更新せず、本人受領を拒否してExecutionなどを作らない。古い判断による開始を防ぐ|tests/integration/awop-04-13-assigned-self-receipt.test.ts:149,154,159: 残す
- CASE|tests/integration/awop-04-13-assigned-self-receipt.test.ts|162|残す|同時割当と本人受領の競合でExecutionとactive Claimを一つに保つ。逐次重複を扱う86行とは競合条件が異なる|tests/integration/awop-04-13-assigned-self-receipt.test.ts:164,168,171: 残す
- CASE|tests/integration/awop-04-13-assigned-self-receipt.test.ts|174|残す|監査書込み失敗時にTask割当、Queue、Decisionを戻す。部分確定すると監査のない割当や不整合が残る|tests/integration/awop-04-13-assigned-self-receipt.test.ts:180,182,187: 残す
- CASE|tests/integration/awop-04-13-checkpoint-receipt.test.ts|144|残す|検証済みCheckpoint保存、同一内容の再送、変更内容の衝突を確認する。重複証拠や異なる内容の誤受理を防ぐ|tests/integration/awop-04-13-checkpoint-receipt.test.ts:146,148,152,160; src/control-server/runner-transport/task-transport.ts:2951: 残す
- CASE|tests/integration/awop-04-13-checkpoint-receipt.test.ts|163|残す|同一Receiptの並行送信を一つのCheckpointとEvidenceに収束させる。144行の逐次再送とは競合条件が異なる|tests/integration/awop-04-13-checkpoint-receipt.test.ts:163,168; src/control-server/task-assignment/queue/queue-repository.ts:710: 残す
- CASE|tests/integration/awop-04-13-checkpoint-receipt.test.ts|172|残す|呼出元Transactionの失敗時にMetadataとEvidenceを両方戻す。片方だけ残ると再開判断の根拠が不整合になる|tests/integration/awop-04-13-checkpoint-receipt.test.ts:175,180; src/control-server/runner-transport/task-transport.ts:2953: 残す
- CASE|tests/integration/awop-04-13-checkpoint-receipt.test.ts|184|残す|存在しない完了Operationを根拠とするReceiptからCheckpointを作らない。別のidentityやstop proofを検査する219行とは入力が異なる|tests/integration/awop-04-13-checkpoint-receipt.test.ts:184,187,190: 残す
- CASE|tests/integration/awop-04-13-checkpoint-receipt.test.ts|193|残す|Viewerへの権限変更、承認撤回、base branch変更後の初回Receiptを拒否する。古い権限や前提で再開用証拠を確定する故障を防ぐ|tests/integration/awop-04-13-checkpoint-receipt.test.ts:193,198,207,214: 残す
- CASE|tests/integration/awop-04-13-checkpoint-receipt.test.ts|219|残す|Project、Session、Generation、Branch、完了Operationまたは安全停止証拠が一致しないReceiptを拒否する。別実行や停止未確認の状態を再開可能と誤認する故障を防ぐ|tests/integration/awop-04-13-checkpoint-receipt.test.ts:221,230,233,238: 残す
- CASE|tests/integration/awop-04-13-checkpoint-receipt.test.ts|241|残す|保存済みReceiptの再送時にも権限失効と保存済みEvidenceの改変を確認する。193行は初回送信の検査であり再送経路を代替しない|tests/integration/awop-04-13-checkpoint-receipt.test.ts:243,251,256: 残す
- CASE|tests/integration/awop-04-13-initial-impact-baseline.test.ts|90|未判定|Taskを持たない初期分析のCode GraphとImpact確定を実DBで扱うが、確認・Result受領から永続化までの製品経路と近接テストの比較が不足|tests/integration/awop-04-13-initial-impact-baseline.test.ts:90,124,260: 未判定
- CASE|tests/integration/awop-04-13-initial-impact-baseline.test.ts|270|未判定|同一Repository再分析時のImpactの親、status、統合先維持を検査する。永続化helperの実入口と、同条件を検証する代替テストの照合が不足|tests/integration/awop-04-13-initial-impact-baseline.test.ts:295,309,313; requirements/08-map.md:180: 未判定
- CASE|tests/unit/awop-04-07-d1-replan-classification-stale.test.ts|288|残す|Evaluator失敗の明示分類から実装修正のSupervisor提案を作る。誤分類は次の作業先を変える|tests/unit/awop-04-07-d1-replan-classification-stale.test.ts:288,299; src/control-server/workflow/task-workflow-production-continuation.ts:478: 残す
- CASE|tests/unit/awop-04-07-d1-replan-classification-stale.test.ts|308|未判定|異なるExecutionとContractを拒否するhelper検査だが、確認したproduction呼出しはcurrent値にResult内の値を渡している。実受領時に別途stale性が拒否される経路と代替検査の照合が必要|tests/unit/awop-04-07-d1-replan-classification-stale.test.ts:308; src/control-server/workflow/task-workflow-production-continuation.ts:483: 未判定
- CASE|tests/unit/awop-04-07-d1-replan-classification-stale.test.ts|316|未判定|不確定結果の追加調査と処理済みIDの重複判定を検査する。production呼出しは空の処理済みIDを渡しているため、実際の重複防止と代替テストを確認する必要がある|tests/unit/awop-04-07-d1-replan-classification-stale.test.ts:316,326,330; src/control-server/workflow/task-workflow-production-continuation.ts:483: 未判定
- CASE|tests/unit/awop-04-07-d1-replan-classification-stale.test.ts|340|残す|同じ説明文でも構造化されたPOLICY_CHANGEとHUMAN_DECISIONを区別しHuman Gateに送る。理由文からの推測に変わると誤った再計画になる|tests/unit/awop-04-07-d1-replan-classification-stale.test.ts:340,355; src/control-server/workflow/task-workflow-production-continuation.ts:483: 残す
- CASE|tests/unit/awop-04-07-d1-replan-classification-stale.test.ts|363|未判定|処理済みIDと失敗分類の欠落を拒否する。分類欠落の製品経路とIDの永続的な供給・重複検査の対応を確認する必要がある|tests/unit/awop-04-07-d1-replan-classification-stale.test.ts:363,375; src/control-server/workflow/task-workflow-production-continuation.ts:483: 未判定
- CASE|tests/unit/awop-04-07-d1-replan-classification-stale.test.ts|381,396|未判定|疎配列とgetterまたはProxyの読取順を検査する。実際の外部入力がこれらの形を取り得るか、製品経路と近接する入力検証テストの照合が不足|tests/unit/awop-04-07-d1-replan-classification-stale.test.ts:381,396; src/control-server/workflow/task-workflow-production-continuation.ts:479: 未判定
- CASE|tests/unit/awop-04-08-d0-snapshot-identity-contract.test.ts|59|残す|ExecutionとContract Versionの各identity要素の差を比較する。誤一致は別実行の検証結果をSnapshotへ結び付ける|tests/unit/awop-04-08-d0-snapshot-identity-contract.test.ts:59; src/control-server/workflow/verification-snapshot/verification-snapshot-binding-contract.ts:890; requirements/04-workflow.md:156: 残す
- CASE|tests/unit/awop-04-08-d0-snapshot-identity-contract.test.ts|86|未判定|Snapshot identityの正規化とfreezeを確認する。保存後・Finalizer再実行時の実際のidentity再構築と、同等の代替検証の照合が不足|tests/unit/awop-04-08-d0-snapshot-identity-contract.test.ts:86; src/control-server/persistence/verification-snapshot-repository.ts:498: 未判定
- CASE|tests/unit/awop-04-08-d0-snapshot-identity-contract.test.ts|101|残す|Snapshot、実行参照、ContractのProject不一致を拒否する。誤って別Projectの検証を結び付けることを防ぐ|tests/unit/awop-04-08-d0-snapshot-identity-contract.test.ts:101; src/control-server/workflow/task-workflow-production-continuation.ts:518: 残す
- CASE|tests/unit/awop-04-08-d0-snapshot-identity-contract.test.ts|126,148|未判定|Snapshot ID欠落や不正schema、下流参照の検査を行う。下流操作と永続化の各入口で到達可能な不正入力および代替テストの照合が不足|tests/unit/awop-04-08-d0-snapshot-identity-contract.test.ts:126,148; src/control-server/persistence/verification-snapshot-repository.ts:498: 未判定
- CASE|tests/unit/awop-04-08-d2-content-digest-comparison.test.ts|71|残す|同一ファイル集合の順序違いと再正規化で同じdigestになることを確認する。順序依存は同一内容を変更済みと誤判定する|tests/unit/awop-04-08-d2-content-digest-comparison.test.ts:71,77,83; requirements/04-workflow.md:158: 残す
- CASE|tests/unit/awop-04-08-d2-content-digest-comparison.test.ts|96|残す|ファイルmodeと内容digestの変化を検証対象の差異として捉える。見逃すと検証後変更を同一内容と誤認する|tests/unit/awop-04-08-d2-content-digest-comparison.test.ts:96,115; src/control-server/workflow/verification-snapshot/verification-snapshot-invalidation-contract.ts:530: 残す
- CASE|tests/unit/awop-04-08-d2-content-digest-comparison.test.ts|119|未判定|一致したWorktree比較結果と追跡identityを検査する。Finalizer再実行や実際の比較結果受領までの経路と代替テストの照合が不足|tests/unit/awop-04-08-d2-content-digest-comparison.test.ts:119,126; src/control-server/workflow/verification-snapshot/verification-snapshot-invalidation-contract.ts:530: 未判定
- CASE|tests/unit/awop-04-08-d2-content-digest-comparison.test.ts|138|残す|SquashやCherry-pickでCommit SHAが変わっても内容一致を認める。SHAだけで比較すると正当な統合結果を差異と誤判定する|tests/unit/awop-04-08-d2-content-digest-comparison.test.ts:138,149; requirements/04-workflow.md:158: 残す
- CASE|tests/unit/awop-04-08-d2-content-digest-comparison.test.ts|155|残す|Remote内容がSnapshotと違う場合に不一致を返す。差異の見逃しは検証済みでない内容の受理につながる|tests/unit/awop-04-08-d2-content-digest-comparison.test.ts:155,166; src/control-server/workflow/verification-snapshot/verification-snapshot-invalidation-contract.ts:530: 残す
- CASE|tests/unit/awop-04-08-d2-content-digest-comparison.test.ts|170|残す|SnapshotまたはRepositoryの参照違いと重複pathを拒否する。異なる対象の比較や曖昧なmanifestによる誤一致を防ぐ|tests/unit/awop-04-08-d2-content-digest-comparison.test.ts:170,179,187; src/control-server/workflow/verification-snapshot/verification-snapshot-invalidation-contract.ts:530: 残す

## Findings

- 報告（未検証）: 確認したEvaluatorのproduction continuationは、分類器にResult内のExecutionとContractをcurrent値として渡し、processedResultIdsには空配列を渡している。この事実だけでは上流のstale・重複防止の有無は判断できない。
- 報告（未検証）: Checkpoint Receiptの保存はRunner Result受領時とQueue処理時のTransactionから呼び出される。対象テストは保存関数を実DB Transaction内で直接呼んでいるため、各入口全体の保証とは区別する必要がある。
- 報告（未検証）: Finalizer再実行から結果受領、状態遷移までの照合と、未判定ケースの近接テスト比較は完了していない。削除可または統合後削除可の結論は出していない。

## Follow-up

- 未判定の宣言について、実トランザクション入口、Finalizer再実行、Result受領、状態遷移と近接テストを照合する。
- 実DBテストは実行していない。実行による検証には、契約で求められた隔離環境が必要。
