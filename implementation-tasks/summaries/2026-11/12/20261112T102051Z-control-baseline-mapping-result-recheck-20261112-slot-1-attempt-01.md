# control-baseline-mapping-result-recheck-20261112 実行Summary

- Task: control-baseline-mapping-result-recheck-20261112
- Worker: slot-1
- Attempt: c89a5940-a5d2-4264-a6fe-075edecd8c4f
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-12T10:20:51.432Z

## 実行結果

更新パッチを現行実装、旧ベースライン、初回レビューと照合しました。初回のエラー分類と各操作のロールバック検証に関する指摘は、候補上で対応されています。実行による検証は依頼の制約に従い行っていません。

## 変更Path

- なし

## 検証

- 指定されたパッチ、初回レビュー、旧ベースラインおよび対象ソース・テストの読み取り: 完了。テスト、DB、Git、外部サービスは使用していません。

## Findings

- 報告（未検証）: 確認済み: 候補の status/action は不正値を null として返し、transaction の呼び出し側が invariant に変換します。read/history は unavailable のままです。これは初回レビューで報告した不正 status/action の分類回帰を解消します。根拠: review-staging-baseline-mapping-result-v2-20261112.patch の mapping、store、transaction の差分。
- 報告（未検証）: 確認済み: History の beforeStatus が null の場合は有効な null のまま保持され、非 null の不正値だけが mapping 失敗になります。候補テストの submit/confirm の準備では、beforeStatus が null の create が成功する必要があります。
- 報告（未検証）: 確認済み: Draft では identifier と content の解析後に status を検査し、History では action、beforeStatus、afterStatus の順に検査しています。これらのプロパティ読み取りと先行する解析エラーの順序は現行・旧ベースラインと一致します。たとえば不正な storedContent が不正 status より先に検出された場合、既存の input-invalid が維持されます。根拠: src/control-server/persistence/baseline-draft-repository-mapping.ts、src/control-server/persistence/baseline-draft-repository-input.ts、review-staging-map-snapshot-baseline-20261112.txt。
- 報告（未検証）: 確認済み: 候補テストは create、submit、confirm ごとに返却 History の draftVersion、action、beforeStatus、afterStatus を不正化し、invariant と Binding、Draft、History、Map、Evidence、Audit の主要な状態・件数を比較します。confirm は両 Audit の追加後に History を検査するため、その失敗経路も対象です。根拠: review-staging-baseline-mapping-result-v2-20261112.patch、src/control-server/persistence/baseline-draft-repository-transaction.ts。
- 報告（未検証）: 残る検証上の限界: ロールバックテストはインメモリの transaction 模倣であり、DB の実ロールバックを示すものではありません。また snapshot は Draft と Binding の一部フィールド、Map と Evidence の件数、Audit と History の件数を比較するため、同数の既存行の内容変更や claimedAt などの残存までは検出できません。候補の失敗経路で完全な状態復元を保証したい場合は、関係する行全体の比較が必要です。根拠: tests/integration/awop-08-04-baseline-draft-persistence.test.ts:352、同:885、候補パッチの snapshot。
- 報告（未検証）: 未検証事項: 複数の不正フィールドが同時に存在する場合のエラー優先順位、および null beforeStatus の返却値そのものを確認する専用 assertion は候補に追加されていません。優先順位の判断は静的なコード照合に基づきます。

## Follow-up

- なし
