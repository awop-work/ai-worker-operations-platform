# native-error-support-boundaries-review-20261102 実行Summary

- Task: native-error-support-boundaries-review-20261102
- Worker: slot-1
- Attempt: efd4ff98-9a58-4b25-89fd-27126c7f953b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T20:55:09.705Z

## 実行結果

指定された5ファミリーを読み取り専用で追跡した。確認コードのfieldは汎用コンシューマーが使用するため、そのまま削除できない。他の4ファミリーはリポジトリ内に専用の本番メタデータ参照を確認できなかったが、Artifact Share、Backup Retention、Operational Alertsにはsrc内で実運用の呼び出し元が見つからず、注入されるポートや将来のcompositionを含む境界の確認が残る。5ファイルのSHA256接頭辞はすべて指定値と一致した。

## 変更Path

- なし

## 検証

- shasum -a 256 対象5ソースファイル: artifact a69a802a、backup 70e1e42f、alerts 7441de0e、metrics 9227246a、confirmation 84d5b526に一致。
- rgによるsrc、tests、対象requirementsの読み取り検索: 生成箇所、直接の呼び出し元、汎用メタデータ参照、関連テストを確認。契約に従いテスト実行やファイル変更は行っていない。

## Findings

- 報告（未検証）: 共通: src/shared/error-family.ts:2-16はWeakSetによる発行元identityとname設定を追加する。対象5ファミリーのis関数の参照はテスト内のみだった。ただし、identityの直接参照がないことだけでは汎用code・fieldコンシューマーの不在は証明できない。
- 報告（未検証）: ArtifactShareIngressError: src/control-server/artifact/artifact-share-ingress.ts:92-135の固定メッセージとcode・fieldを、同:328-331のfailから入力検証、認可、transaction、補償失敗で生成する。同:1296-1344はrepository errorの再送出、rollback後の補償、元エラー再送出を行う。src内にこのingressモジュールのimportは見つからず、identity・codeの確認はtests/unit/awop-09-08-artifact-share-ingress.test.ts:162ほかとtests/integration/awop-09-08-artifact-share-transaction.test.ts:807で行われる。提案は既存の固定メッセージを使う直接Errorとし、これら2テストのidentity/code確認を対応する安全なメッセージと失敗動作の確認に置き換えること。ただし注入されたtransactionRunnerや外側の未確認compositionがcodeを分類する可能性を解消してから適用する。補償とrepository errorの扱いは維持する。
- 報告（未検証）: BackupRetentionError: src/control-server/backup/backup-retention.ts:29-78にcode別固定メッセージがあり、同:232-286、453、730-765で生成する。同:748-765では別系統のBackupRestoreErrorのidentityとcodeを読み、manual、integrity、replay失敗へ分類する。この入力側分類と同:114-115、356、372の結果failureCodeは維持が必要。出力されるBackupRetentionError自体のcode参照はtests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:390-465で確認でき、src内にretentionモジュールのimportは見つからない。提案は出力エラーを既存の分類別固定メッセージを持つ直接Errorにし、同ユニットテストの4つのcode判定を分類別メッセージと副作用順序の検証へ変更すること。ただし運用側の未確認compositionによるcode分類を確認するまで確定できない。requirements/10-deployment-and-quality.md:73-75、134の保持・復元順序を変えてはならない。
- 報告（未検証）: OperationalAlertValidationError: src/control-server/observability/operational-alerts.ts:69-95、136-141でcodeと任意fieldから生成する。同:219-255はSafeMetric等のエラーを無条件catchしSAMPLE_INVALIDへ変換する。src内でevaluatorの呼び出し元や専用identity/code/name/fieldコンシューマーは見つからず、tests/unit/awop-10-07-c1-alert-runbook-thresholds.test.ts:58、130、163とtests/unit/awop-10-07-r1-retry-stale-counter-aggregation.test.ts:97、199がidentityまたはcodeを検査する。提案は既存の制御されたcodeとfieldをメッセージとして保持する直接Errorにし、これら2テストを失敗分類と入力拒否の確認へ変更すること。実運用のevaluator接続先が未確認のため、汎用メタデータ利用は確定できない。
- 報告（未検証）: SafeMetricValidationError: src/shared/metrics/safe-metrics.ts:56-83、97-101で生成し、同:131-205で有限の許可リスト、値、incrementを検証する。src/control-server/observability/operational-alerts.ts:219-255とoperational-counter-aggregation.ts:100-115、151-160は例外を無条件で別分類へ変換し、operational-metrics.ts:84-86、119-128は直接伝播する。専用identity/code/name/fieldのsrc内参照は見つからず、tests/unit/awop-10-07-c0-safe-metrics-labels.test.ts:44-66がidentityとcodeを検査する。提案は許可済みの分類と固定fieldだけを含む既存メッセージの直接Errorにし、同テストを分類と危険なラベル拒否の確認に変更すること。sinkへの直接伝播先のcompositionは未確認であり、入力値や未知のラベル名をメッセージに追加しない。
- 報告（未検証）: ConfirmationCodeContractError: src/control-server/confirmation-code/confirmation-code-contract.ts:56-81、179-183から生成される。src/control-server/persistence/confirmation-code-repository-input.ts:216-235のparseContractはidentityを使わず、例外の汎用fieldを読みrepository入力エラーへ引き継ぐためfieldは本番挙動に必要。lifecycle.ts:313-351は契約エラーを別の入力エラーへ変換し、コード入力では固定fieldを指定する。tests/unit/confirmation-code-repository.test.ts:410-438はrepositoryのfieldと契約エラーのidentity・fieldを確認する。提案はidentity、name、codeだけを除いた直接Errorにfieldを付与するか、parseContractの各呼び出しで固定fieldを明示してから完全な直接Errorへ移すこと。後者は多数の呼び出し箇所の対応関係を検証する必要がある。既存の安全なメッセージを保持し、確認コードやメールを含めない。

## Follow-up

- Artifact Share、Backup Retention、Operational AlertsとSafe Metricsの実運用compositionまたは注入ポートのエラー処理を特定し、汎用code・name・fieldによる分類がないことを確認する。
- 確認コードを完全な無装飾Errorにする場合は、repository入力のfield引き継ぎを維持する設計と対応テストを先に確定する。
