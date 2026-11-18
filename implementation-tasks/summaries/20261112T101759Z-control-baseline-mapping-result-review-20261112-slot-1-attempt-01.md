# control-baseline-mapping-result-review-20261112 実行Summary

- Task: control-baseline-mapping-result-review-20261112
- Worker: slot-1
- Attempt: 0bd214c2-dd92-4467-8832-9a683f748521
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-12T10:17:59.505Z

## 実行結果

指定パッチを現行ファイルと旧ベースラインに照合し、エラー分類の回帰とロールバック検証の不足を確認しました。ファイルは変更していません。

## 変更Path

- なし

## 検証

- 指定ファイルと提供されたパッチ・旧ベースラインの読み取り: 完了。契約に従い、テスト、DB、Git、外部サービスは使用していません。

## Findings

- 報告（未検証）: [P1] status/action の不正値が invariant ではなく unavailable に分類されます。パッチは toDraftRecord/toHistoryRecord の直接検査だけを null に変換していますが、現行の baseline-draft-repository-mapping.ts:69 と :76 の status/action は通常の Error を投げたままです。transaction.ts:273 の変換ではその Error は unavailable になり、旧ベースラインの failInvariant と異なります。例えば保存済み Draft の status が不正なら submit は invariant を返さず、create/submit が返した History の action が不正な場合も同様です。status/action の検証失敗も明示的な mapping 結果として扱い、通常の予期しない例外と区別する必要があります。対象: src/control-server/persistence/baseline-draft-repository-mapping.ts:69、review-staging-baseline-mapping-result-20261112.patch:3。
- 報告（未検証）: [P2] 追加テストは不正な返却 History を submit で検証していますが、create の Binding claim と Draft 作成、confirm の Map と2件の Audit を含むロールバックは、この新しい mapping 失敗経路では検証していません。既存の Audit 失敗テストは別の失敗点です。create と confirm で返却 History を不正にし、invariant と各変更のロールバックを確認するテストが必要です。対象: review-staging-baseline-mapping-result-20261112.patch:172、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2832。

## Follow-up

- なし
