# control-backup-restore-rejection-final-review-20261104 実行Summary

- Task: control-backup-restore-rejection-final-review-20261104
- Worker: slot-2
- Attempt: 2a5a1227-a254-436e-9bea-dfeeba6183a2
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-04T04:24:21.780Z

## 実行結果

HEAD 033f0e0089d495ad2168a0c0b6e4bc529a412bf8 と現在の差分を指定範囲でレビューしました。修正を要する具体的な欠陥は確認できませんでした。実DBと実際の復元の検証は未実施で、受入判断に向けた確認として残ります。

## 変更Path

- なし

## 検証

- 読み取り専用のソース・HEAD差分・要件・テスト・実行Summary確認: 実施。テスト、型検査、DB、実際の復元は本レビューでは実行していません。
- 対象3テストの実行および対象noEmit型検査: Worker Summaryは28件成功・skipなし、型検査成功と報告しています。独立した再実行結果ではありません。

## Findings

- 報告（未検証）: 観察: src/control-server/backup/backup-restore.ts:523 ではProject scope、世代、全payloadを安全マーカー作成前に検証し、失敗をrejectします。tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:340 と :364 は破損snapshot、不正scope、世代不一致で副作用がないことを検査しています。
- 報告（未検証）: 観察: src/control-server/backup/backup-restore.ts:542 以降はDB復元、削除記録の再適用、Artifact提供、世代更新、安全マーカー完了の順です。失敗時は完了前のマーカーをunsafeにするよう依頼します。tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:326 と tests/unit/awop-10-04-c0-restore-generation-invalidation.test.ts:434 は順序と失敗経路を検査しています。マーカーの永続性と実際の遮断はポート実装の契約に依存し、この範囲のunit testだけでは証明できません。
- 報告（未検証）: 観察: src/control-server/backup/backup-retention.ts:683 のフラグはRestore内部の検証失敗通知でのみ設定され、外部ポートの例外内容を分類に使いません。偽装codeを持つDB例外のテストは同ファイルのテスト:357 にあります。通常のポート例外は固定メッセージへ変換されます。
- 報告（未検証）: 判断: onValidationFailureは公開関数の引数と可変フラグを追加しますが、検証由来と外部ポート由来を安全に区別する役割があります。指定範囲の証拠だけでは、これを禁止された迂回wrapperと断定できず、同じ信頼境界を保つより小さい代案も確認できませんでした。
- 報告（未検証）: 未確認: 実DB、実際の復元、Productionにおける安全マーカーの遮断は今回のレビューおよびWorker報告で実施されていません。要件 requirements/10-deployment-and-quality.md の復旧順序と途中失敗時の安全境界に対する実環境確認は保留です。

## Follow-up

- 統合時に指定された最終検証を行い、専用DBと実際の復元・安全マーカーの確認を所定の環境で実施してください。
