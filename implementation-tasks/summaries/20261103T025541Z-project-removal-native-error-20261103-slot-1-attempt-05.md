# project-removal-native-error-20261103 実行Summary

- Task: project-removal-native-error-20261103
- Worker: slot-1
- Attempt: 2f0ae99f-1a5a-4fa5-a2b4-54980bbc8391
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-03T02:55:41.664Z

## 実行結果

現状と初期版の分類を照合し、回帰を再現しました。信頼できる結果値を使う実装とテスト更新は完了していません。既存差分を保持し、ファイルは変更していません。

## 変更Path

- なし

## 検証

- shasum -a 256 browser-api/project-removal-contract.ts browser-api/project-removal-snapshot.ts tests/project-removal-contract.test.ts: 3ファイルとも指定ハッシュと一致。
- npm run typecheck: 成功。
- npm run build; node --test --experimental-strip-types tests/project-removal-contract.test.ts: 一時コピーで実行。buildは成功、対象テストは11件成功・1件失敗。Proxyのget例外をserializerがserialization failureではなくcontract failureとして報告した。
- git diff --check: 成功。

## Findings

- 報告（未検証）: 初期版ではdescriptor例外と取り消し済みProxyのArray.isArray例外はserialization failure、prototype／ownKeys例外はcontract failureに分類される。
- 報告（未検証）: 現状のserializerは入力アクセス例外を一律にcontract failureへ変換するため、指定された分類を保持していない。
- 報告（未検証）: browser-api/index.tsは対象モジュールをexport *で公開しているため、snapshotとrequestの内部parserを共有する実装では公開entrypointを増やさない構成の検討が必要。

## Follow-up

- 指定された信頼済みdiscriminated unionによる内部parserの実装、全分岐の回帰テスト更新、再検証が必要。
