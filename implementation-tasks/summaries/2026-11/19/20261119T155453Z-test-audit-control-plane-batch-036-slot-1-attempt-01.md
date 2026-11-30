# test-audit-control-plane-batch-036 実行Summary

- Task: test-audit-control-plane-batch-036
- Worker: slot-1
- Attempt: 000e04a1-7edc-4a0b-8bfd-fb65230640bb
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:54:53.733Z

## 実行結果

静的調査による分類: test宣言9件、登録されるケース9件。動的登録・展開パラメータなし。主分類 A=8、D=1、B=C=E=F=U=0。実行状態とテストの価値は重複し、Aの8件にも現行CIでは実行されないというD相当の状態がある。

## 変更Path

- なし

## 検証

- 静的ファイル閲覧・検索のみ: テスト実行、ビルド、外部接続なし。CI実行結果や実測のpass/skipは未確認。

## Findings

- 報告（未検証）: 実行経路: package.json:43-45,51-55 の通常実行はコンパイル済みテストを収集するが、tsconfig.control-plane-tests.json:38-160、tsconfig.repository-remaining.json:33-105、tsconfig.repository-maintenance.json:28-38 の対象に本ファイルは含まれず、ファイル名による参照も見つからない。CIのPR用および手動DB gateにも直接登録されていない（.github/workflows/ci.yml:33-105,158-199、.github/actions/run-*-database-gates/action.yml）。通常checkはさらにRUN_DATABASE_INTEGRATION=0。したがって現行CIの新規ビルドでは9件とも実行されない。直接指定した実行や専用DBでのローカル実行は可能であり、到達不能なコードという意味ではない。古いdistが残る環境については断定しない。
- 報告（未検証）: tests/integration/awop-09-08-artifact-share-transaction.test.ts:426 — D: dedicated integration requires the loopback awop_test database。opt-in時に専用ローカルDBの条件を検証する安全ガードで、無効URLなら失敗する有効なassertion。ただし上記CI登録・build入口がなく実行されない。opt-inなしではskip。
- 報告（未検証）: tests/integration/awop-09-08-artifact-share-transaction.test.ts:432 — A: a committed share retires staging ownership without an active cleanup fence。正常共有後のATTACHED、ARTIFACT_SHARED、Volume保持、COMMITTED ownership、retryなし、cleanup一覧空、永続Auditを同時確認。R10 ticket:47-48,61-64の実DB境界。副次的に現行CIではD相当。
- 報告（未検証）: tests/integration/awop-09-08-artifact-share-transaction.test.ts:484 — A: a post-commit runner rejection preserves the committed Artifact body。実DB commit後にrunnerがrejectするfaultで、削除されずbody、metadata、COMMITTED、Auditが残ることを確認。R11 ticket:43-58のcommit曖昧性。副次的に現行CIではD相当。
- 報告（未検証）: tests/integration/awop-09-08-artifact-share-transaction.test.ts:536 — A: a staging ownership transaction fault prevents a transaction-bound share Volume write。ownership用transactionを失敗させ、store unavailable、Volume未書込み、metadata・ownership・Audit不存在を確認。R10 ticket:47,61の追跡不能body防止。副次的に現行CIではD相当。
- 報告（未検証）: tests/integration/awop-09-08-artifact-share-transaction.test.ts:592 — A: an outer transaction rollback removes Audit and Artifact Metadata together。実DB外側transactionをrollbackし、Auditとmetadataの両方が存在せず、外部bodyが補償削除されることを確認。R3 ticket:14-16,44-48のatomicity。副次的に現行CIではD相当。
- 報告（未検証）: tests/integration/awop-09-08-artifact-share-transaction.test.ts:639 — A: a rollback compensation failure is reported and does not look committed。rollback後のdelete失敗でエラー、body残存、Projectに紐づくDELETE_FAILEDとretry時刻、metadata・共有Audit不存在を確認。R6 ticket:48-63のdurable recoveryに対応。副次的に現行CIではD相当。
- 報告（未検証）: tests/integration/awop-09-08-artifact-share-transaction.test.ts:694 — A: a failed rollback compensation is durable and converges after repository restart。delete失敗後の永続状態と翌日retry時刻、再生成したrepositoryでの削除・COMPLETED、retry解除、4種類のcleanup Auditを確認。R6 ticket:48-63の実DB recovery。再起動の代用はrepository再生成であり、別process再起動は実施していない。副次的に現行CIではD相当。
- 報告（未検証）: tests/integration/awop-09-08-artifact-share-transaction.test.ts:787 — A: Audit failure rolls back Repository create and compensates the Volume write。Audit append fault時、失敗返却、metadata不存在、body補償削除、cleanup COMPLETEDを確認。外部VolumeとDBの複合失敗境界であり、:592の外側rollbackとは注入点が異なる。副次的に現行CIではD相当。
- 報告（未検証）: tests/integration/awop-09-08-artifact-share-transaction.test.ts:831 — A: Repository failure prevents the later Audit append。Volume put faultでstore unavailable、Auditとmetadataの不存在を実DBで確認。tests/unit/awop-09-08-artifact-share-ingress.test.ts:230はquota faultとmock Auditであり、同じfault・実DB境界ではない。副次的に現行CIではD相当。
- 報告（未検証）: 根拠の補足: requirements/09-interface-and-artifacts.md:210-232 は共有、Audit、失敗時の追跡・retryを要求する。tests/unit/awop-09-08-artifact-share-ingress.test.ts:203-228 はmock transactionの補償呼出しを検証するが、実DB rollback・永続cleanupやcommit後の曖昧性を同一境界で検出しないため、B/Eの根拠とはしない。各Aは検査した範囲で重要な境界を持つという判断であり、全repository中の唯一性の証明ではない。
- 報告（未検証）: Coordinator指定baselineは926772ffe2e8b13644de942190671860012db6c7。提供された会話冒頭のgit statusは短縮HEAD 926772fで一致するが、現在のHEADや作業ツリーは別途コマンドで確認していない。後続変更を示す証拠は観測していない。

## Follow-up

- CIでの実DB保証を維持する必要がある場合は、このファイルを適切なDB gateへ登録し、専用DB条件で実行されることを別途確認する。登録方法や実行頻度の変更は本調査では行っていない。
