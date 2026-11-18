# control-stored-map-invariants-review-20261112 実行Summary

- Task: control-stored-map-invariants-review-20261112
- Worker: slot-1
- Attempt: 2e06b597-991f-4a82-a872-955a0b0048b0
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-12T10:26:46.258Z

## 実行結果

宣言された範囲では、候補パッチによる具体的な受入値、評価順序、認証・ロールバックの退行は確認できませんでした。Restore generation の変更経路と複数フィールドが不正な場合の評価順序には、追加の検証証拠が必要です。

## 変更Path

- なし

## 検証

- 指定されたパッチ、ベースライン、対象ソースおよびテストの読み取り: 実施。契約に従い、テスト、Git、DB、外部サービスは使用していません。

## Findings

- 報告（未検証）: 観察: 候補パッチの各 parser は従来と同じ値を受理し、不正値を undefined で返します。Map snapshot の各呼び出し箇所は直後に undefined を invariant error に変換し、nullable フィールドの null を維持します。指定ベースラインの HEAD は同じ repository error を直接送出し、パッチの変更前は通常の Error を送出します。根拠: src/control-server/persistence/baseline-draft-repository-mapping.ts、src/control-server/persistence/baseline-draft-map-snapshot.ts、review-staging-stored-map-invariants-20261112.patch、review-staging-map-snapshot-baseline-20261112.txt。
- 報告（未検証）: 観察: snapshot のフィールド読み取り順と identity 判定、CALLS／IMPORTS に限る自己エッジの許可は維持されています。versionNumber は mapKind と status の確認後、restoreGeneration はその後に評価されます。根拠: src/control-server/persistence/baseline-draft-map-snapshot.ts:119、src/control-server/persistence/baseline-draft-map-snapshot.ts:187。
- 報告（未検証）: 観察: 候補は Code Graph の generation を snapshot 読み取り前に、Initial Impact の generation を snapshot の解析後かつ書き込み前に検証します。Initial Impact の既存 snapshot との比較、証拠照合、書き込み箇所は検証済み値または再検証を使用します。根拠: src/control-server/persistence/baseline-draft-map-transaction.ts:111、src/control-server/persistence/initial-impact-baseline.ts:79、review-staging-stored-map-invariants-20261112.patch。
- 報告（未検証）: 検証不足: 追加された Initial Impact テストは空の snapshot と proposal なしの経路だけを使います。Code Graph transaction の不正 generation、既存 Impact snapshot の generation 不一致、および proposal／証拠作成経路での検証と transaction rollback は、この差分に示されたテストでは確認できません。根拠: tests/unit/awop-04-13-initial-impact-baseline.test.ts、review-staging-stored-map-invariants-20261112.patch。
- 報告（未検証）: 検証不足: 既存の評価順序テストは有効な異なる projectId と後続 getter の例です。不正な先行フィールドと後続の例外を組み合わせた場合の短絡、ならびに node／edge の順序は対象テストで明示されていません。根拠: tests/unit/awop-08-04-map-snapshot-guard.test.ts:89。

## Follow-up

- 変更対象 parser の全利用箇所と対象要件・正式 Ticket は宣言された read scope だけでは網羅できません。全 call site と要件への適合を確定するには、該当ファイルの読み取り範囲を提示してください。
- 提案: 上記 generation の変更経路と複数フィールド不正時の評価順序を対象とする検証証拠を追加してください。
