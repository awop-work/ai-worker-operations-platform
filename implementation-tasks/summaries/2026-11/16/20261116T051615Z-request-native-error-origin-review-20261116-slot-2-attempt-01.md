# request-native-error-origin-review-20261116 実行Summary

- Task: request-native-error-origin-review-20261116
- Worker: slot-2
- Attempt: 1e136a94-5f93-44ef-b8df-ee1b7216d197
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-16T05:16:15.092Z

## 実行結果

現行コードのエラー分類とトランザクション境界を確認した。指定された2件の即時 before/after patch が見つからず、以前の issued-error identity との比較と、本番で到達可能な回帰の確定はできなかった。

## 変更Path

- なし

## 検証

- 指定された patch 名をリポジトリ内および /tmp、[local path omitted] で検索: 両ファイルとも見つからなかった。
- 指定 read scope 内の現行実装と関連テストを読み取り: テスト、DB、外部サービスは実行・利用していない。

## Findings

- 報告（未検証）: 観察: src/control-server/request/request-plan-errors.ts:34 と src/control-server/request/request-conversation-store-contract.ts:32 は Symbol を export し、各 classifier は Error の cause と message を判定する。このため、インプロセスの依存実装は Symbol を import して同じ分類の Error を作成でき、発行済み Error の message や cause の変更も分類結果に影響する。これは依存注入を使った再現であり、HTTP や Runner の未信頼入力が Symbol を指定できることを示すものではない。
- 報告（未検証）: 観察: src/control-server/runner-transport/request-conversation-transport.ts:211 は store が投げた Error を分類し、INPUT_INVALID、BINDING_CONFLICT、IDENTITY_CONFLICT などを transport の結果に変換する。tests/unit/awop-09-21-c14-conversation-transport.test.ts:301 は Symbol 付き Error、Symbol なしの同一 message、別の code を持つ Error の分類を検証している。
- 報告（未検証）: 観察: src/control-server/persistence/request-conversation-operation-repository.ts:418 は transaction からの Error を分類して再送出する。src/control-server/request/request-plan-control.ts:2404 の intake 適用では専用 rollback Error のオブジェクト同一性を維持し、拒否時は transaction の外で認可拒否または stale に変換する。分類は transaction の catch 内で行われるため、確認した経路だけから rollback が失われるとは言えない。
- 報告（未検証）: 観察: src/control-server/request/request-production-composition.ts:261 は Runner binding の読み取り失敗を捕捉し、RUNNER_UNAVAILABLE と判定された Error だけを再送出する。tests/unit/awop-09-21-c2-request-plan-control.test.ts:1817 は Symbol 付き Error の応答と、同じ message を持つ無関係な Error の分類を検証している。
- 報告（未検証）: 未解決: 指定 patch がないため、旧実装が変更後 message をどう扱ったか、各差分で新たに変わった依存実装・本番経路、具体的な修正の必要性を確定できない。現行 classifier の性質だけを根拠に本番回帰とは判定しない。

## Follow-up

- request-plan-native-errors-v2-20261116.patch と request-conversation-store-native-errors-20261116.patch の所在、または両差分の内容を提示してください。比較後に旧 identity との差、本番到達性、必要なら最小修正を判定できます。
