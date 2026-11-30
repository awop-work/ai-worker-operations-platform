# test-case-audit2-cp-conflict-detection-physical-and-semantic-1-part-b 実行Summary

- Task: test-case-audit2-cp-conflict-detection-physical-and-semantic-1-part-b
- Worker: slot-1
- Attempt: f5e3e404-b4f0-4372-83bb-1e45c79422f1
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:19:02.220Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の16宣言を照合した。FIFOの2宣言は、対象の評価関数と現行製品経路の対応を確認できず未判定とした。残り14宣言は、近いケースと製品経路を比較して判定した。

## 変更Path

- なし

## 検証

- CASE|tests/integration/awop-07-05-c0-fifo-waiting-rules.test.ts|69|未判定|先行Task完了後の順番待ち解除と投入日時保持。evaluateQueueの製品呼び出しが見つからず、現行受領経路で同じ状態遷移を観測する代替の有無が不足|src/control-server/task-assignment/queue/queue-ordering.ts:637、src/control-server/task-assignment/cli-task-receipt-production.ts:966、requirements/07-conflict-and-gates.md:274: 静的照合
- CASE|tests/integration/awop-07-05-c0-fifo-waiting-rules.test.ts|98|未判定|保留解除Taskが末尾に入り先行権を奪わない条件。DBテストは再投入順序を確認するが、現行受領経路での後続Taskの受領可否との対応が不足|tests/integration/awop-06-05-queue-ordering.test.ts:365、tests/unit/awop-07-05-c0-fifo-waiting-rules.test.ts:219、src/control-server/task-assignment/cli-task-receipt-production.ts:966、requirements/07-conflict-and-gates.md:276: 静的照合
- CASE|tests/integration/awop-07-05-c1-conflict-reevaluation-races.test.ts|269|残す|Decision保存後にMap Versionが変化すると受領前再検査で拒否する。見逃すと古い判定を適用する。Reservation変更の別テストは対象参照と適用phaseが異なる|src/control-server/task-assignment/cli-task-receipt-production.ts:1031、src/control-server/conflict/conflict-decision-application.ts:1219、tests/integration/awop-07-03-conflict-decision-apply.test.ts:368: 静的照合
- CASE|tests/integration/awop-07-05-c1-conflict-reevaluation-races.test.ts|313|残す|再検査後から適用mutationのcommitまでMap更新を待たせる。ロックが外れると検査と適用の間に入力が変わる。269は更新が先に完了する別の順序|src/control-server/conflict/conflict-decision-application.ts:942、src/control-server/conflict/conflict-decision-application.ts:1207、tests/integration/awop-07-05-c1-conflict-reevaluation-races.test.ts:344: 静的照合
- CASE|tests/unit/awop-07-02-determinism-unknown.test.ts|69|残す|同一Projectの別Repositoryで一方のNodeに意味メタデータがない場合はreviewとする。誤って実行可能とすると未知の意味競合を通す。近い欠落テストは入力交換時の同一結果を確認しない|tests/unit/awop-07-02-semantic-impact.test.ts:147、src/control-server/persistence/task-plan-workflow-admission.ts:201、requirements/07-conflict-and-gates.md:122: 静的照合
- CASE|tests/unit/awop-07-02-determinism-unknown.test.ts|85|削除可|同一Project・別RepositoryのMODIFYで変更後の意味状態が欠落するとreviewにする。同条件とdecision・unknownは代替テストが確認済み|tests/unit/awop-07-02-semantic-impact-review.test.ts:269、src/control-server/persistence/task-plan-workflow-admission.ts:209: 静的照合
- CASE|tests/unit/awop-07-02-determinism-unknown.test.ts|102|残す|別Repositoryの同一API契約についてDELETEとADDを比較し競合とする。誤判定は相容れない変更のadmissionにつながる。近いテストはDELETE対MODIFYとADD対MODIFYであり、DELETE対ADDではない|tests/unit/awop-07-02-semantic-impact-review.test.ts:199、src/control-server/persistence/task-plan-workflow-admission.ts:209、requirements/07-conflict-and-gates.md:112: 静的照合
- CASE|tests/unit/awop-07-02-determinism-unknown.test.ts|124|残す|同一Project内のTask Impact配列と意味配列の順番変更でdecision・evidenceが変動しないことを確認する。順序依存は保存される比較結果を不安定にする。同一入力の反復テストは並べ替えを検証しない|src/control-server/conflict/conflict-semantic-impact.ts:486、src/control-server/persistence/task-plan-workflow-admission.ts:245、tests/unit/awop-07-02-semantic-impact.test.ts:165: 静的照合
- CASE|tests/unit/awop-07-02-determinism-unknown.test.ts|168|統合後削除可|同じSnapshotの反復結果とfreezeを確認する。別テストは生入力の反復・freezeを確認するがSnapshotラッパーを渡していない。削除前にその代替へSnapshot入力の同一結果とfreezeの確認を追加する|tests/unit/awop-07-02-semantic-impact.test.ts:165、src/control-server/persistence/task-plan-workflow-admission.ts:201、tests/unit/awop-07-02-determinism-unknown.test.ts:178: 静的照合
- CASE|tests/unit/awop-07-02-physical-overlap-review.test.ts|116|残す|関連TaskのWRITE Nodeと相手TaskのREAD Nodeが同一Repository・同一対象の場合、当該Taskとaccess modeを保持して競合とする。取り違えは競合漏れにつながる。単一TaskのNode比較では代替できない|tests/unit/awop-07-02-physical-overlap-review.test.ts:117、src/control-server/conflict/conflict-physical-overlap.ts:377、requirements/07-conflict-and-gates.md:112: 静的照合
- CASE|tests/unit/awop-07-02-physical-overlap-review.test.ts|156|残す|同じFileを双方がREADし、一方に別NodeのWRITEがある場合はFileをWRITE扱いしない。混同すると無関係なadmissionが拒否される|tests/unit/awop-07-02-physical-overlap-review.test.ts:157、src/control-server/persistence/task-plan-workflow-admission.ts:206、requirements/07-conflict-and-gates.md:116: 静的照合
- CASE|tests/unit/awop-07-02-physical-overlap-review.test.ts|177|残す|複数Repositoryのうち一方のscopeにTask Impactがない場合はreviewとする。対象Repositoryの未解析を見落とすと競合漏れになる。対象Fileのaccess mode不明とは不足箇所が異なる|src/control-server/conflict/conflict-physical-overlap.ts:235、tests/unit/awop-07-02-physical-overlap-review.test.ts:204、requirements/07-conflict-and-gates.md:120: 静的照合
- CASE|tests/unit/awop-07-02-physical-overlap-review.test.ts|204|残す|scopeのFileに対応するaccess modeがなく、別NodeのWRITEだけがある場合はreviewとする。他Nodeからaccess modeを推定するとFile競合を誤る|src/control-server/conflict/conflict-physical-overlap.ts:192、src/control-server/persistence/task-plan-workflow-admission.ts:206、requirements/07-conflict-and-gates.md:120: 静的照合
- CASE|tests/unit/awop-07-02-physical-overlap-review.test.ts|228|残す|親ディレクトリscopeに一部のFile Impactしかない場合はreviewとする。子File一件を親全体の網羅と誤認すると別の子FileへのWRITEを見落とす|tests/unit/awop-07-02-physical-overlap-review.test.ts:230、src/control-server/conflict/conflict-physical-overlap.ts:214、requirements/07-conflict-and-gates.md:120: 静的照合
- CASE|tests/unit/awop-07-02-physical-overlap-review.test.ts|253|残す|Impactの正規対象を特定できない場合はreviewとする。対象不明を無競合と扱うと同一Nodeの競合を見落とす。scope内Fileのaccess mode不足とは異なる入力欠落|src/control-server/conflict/conflict-physical-overlap.ts:174、tests/unit/awop-07-02-physical-overlap-review.test.ts:204、requirements/07-conflict-and-gates.md:120: 静的照合
- CASE|tests/unit/awop-07-02-physical-overlap-review.test.ts|284|残す|複数Repository・Impact・scopeの並べ替え後も物理競合とevidenceを同一にする。順序依存は保存比較結果を不安定にする。同一入力の反復テストは順序変更を検証しない|src/control-server/conflict/conflict-physical-overlap.ts:377、src/control-server/persistence/task-plan-workflow-admission.ts:245、tests/unit/awop-07-02-physical-overlap.test.ts:134: 静的照合

## Findings

- 報告（未検証）: 物理・意味評価は src/control-server/persistence/task-plan-workflow-admission.ts:197 から呼ばれ、同ファイル:214 以降のQueue登録前に判定される。
- 報告（未検証）: FIFOの2ケースは現行入口での対応観測が不足するため、テスト対象helperが直接呼ばれないことだけを根拠に削除可能とは判定していない。
- 報告（未検証）: DBテストや実アプリは実行していない。専用の隔離環境を準備しないという制約に従った。

## Follow-up

- FIFOの2ケースについて、現行受領経路における先行Task完了後の受領可否と、保留解除後の順序・日時を観測するテストを特定または追加してから削除可否を確定する。
