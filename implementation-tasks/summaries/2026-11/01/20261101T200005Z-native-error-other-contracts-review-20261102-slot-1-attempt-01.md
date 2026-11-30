# native-error-other-contracts-review-20261102 実行Summary

- Task: native-error-other-contracts-review-20261102
- Worker: slot-1
- Attempt: a0caae94-99f4-4e3c-aed6-d1efbf9ff041
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T20:00:05.220Z

## 実行結果

7つのエラー群と確認できた消費箇所を調査した。confirmation-codeのfieldは名前付きguardを介さない本番コードでも使われ、backup retentionのcodeも汎用的な判定でテストされている。全ての間接経路を追跡しきれていないため、メタデータや識別機構を振る舞いを変えずに削除できるとは確定しない。

## 変更Path

- なし

## 検証

- 読み取り専用のコード・テスト・要件調査: 実施。契約に従いテスト、ネットワーク接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 共通: src/shared/error-family.ts はnative Errorにnameを設定し、WeakSetで発行元identityを保持する。guardを単なるnameやcodeの比較へ置き換えると、偽装されたErrorの判定が変わる。現時点で振る舞いを変えずに削除可能と断定できるwrapperやmetadataはない。
- 報告（未検証）: Artifact: src/control-server/artifact/artifact-share-ingress.ts:115 は固定メッセージ、code、fieldと発行元identityを持つ。tests/unit/awop-09-08-artifact-share-ingress.test.ts:162 と tests/integration/awop-09-08-artifact-share-transaction.test.ts:807 はguardとcodeを消費する。調査した範囲ではfieldやnameの直接消費は確認できなかったが、汎用消費は未確定。本文やmetadata値をエラーへ反映しない安全境界を維持する必要がある。
- 報告（未検証）: Backup: src/control-server/backup/backup-retention.ts:47 はcodeとidentityを持つ。名前付きguardの参照がなくても、tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:390 は汎用のError・code判定で失敗を区別しており、codeは削除候補ではない。nameとidentityの追加消費は未確定。復元時の削除記録再適用と手動復元の要件は requirements/13-decisions.md:99 にある。
- 報告（未検証）: Confirmation code: src/control-server/confirmation-code/confirmation-code-contract.ts:59 はcode、field、identityを持つ。src/control-server/persistence/confirmation-code-repository-input.ts:220 はguardなしで任意のerror.fieldを読み、repositoryエラーへ伝播する。本番挙動を保つにはfieldが必要。tests/unit/confirmation-code-repository.test.ts:418 と :437 はrepository側のcode・field、contract側のidentity・fieldを確認する。contractのcodeとnameの他の消費は未確定。
- 報告（未検証）: Operational alerts: src/control-server/observability/operational-alerts.ts:74 はcode、field、identityを持ち、tests/unit/awop-10-07-c1-alert-runbook-thresholds.test.ts:130 と tests/unit/awop-10-07-r1-retry-stale-counter-aggregation.test.ts:97 はidentityとcodeを判定する。src/control-server/observability/operational-alerts.ts:219 はmetric検証失敗を包括的にSAMPLE_INVALIDへ変換する。fieldとnameの他の消費は未確定。
- 報告（未検証）: Provider permission: src/control-server/provider-permission.ts:68 は固定code、field、identityを持つ。名前付きguardの外部参照は検索で見つからず、確認したrepository入力経路は例外を捕捉して変換する。ただし src/control-server/persistence/provider-permission-repository.ts:741 には汎用code判定があり、対象エラーがその判定に到達するかを完全には追跡できていない。code、field、name、identityの削除可否は未確定。
- 報告（未検証）: Safe metrics: src/shared/metrics/safe-metrics.ts:63 はcode、field、identityを持ち、tests/unit/awop-10-07-c0-safe-metrics-labels.test.ts:44 でidentityとcodeを検証する。alerts側はこの例外を包括的に変換するが、他の呼び出し先での汎用metadata消費は未確定。安全な固定ラベル以外の拒否と入力値を漏らさないエラーを保つ必要がある。
- 報告（未検証）: State-machine harness: src/shared/state-machine-test-harness.ts:101 はcode、caseName、caseIndex、identityを持つ。tests/unit/state-machine-test-harness.test.ts:208 はこれらを直接検証する。nameの他の消費は未確定。エラーメッセージへ入力状態や例外内容をコピーしない性質も維持する必要がある。

## Follow-up

- 各公開factoryの呼び出しから全てのcatch、汎用serializer、logger、テストヘルパーまで追跡し、name・field・code・identityの消費有無を確定する。
- native Errorへの簡素化を検討する場合は、既存の識別・metadata・安全なメッセージを維持する案を対象テストで検証する。identityやmetadataを削除する案は現在の振る舞いの変更として扱う。
