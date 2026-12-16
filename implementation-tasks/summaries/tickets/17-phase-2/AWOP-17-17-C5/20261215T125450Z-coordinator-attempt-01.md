# AWOP-17-17-C5 Java・Kotlinの宣言と参照の確認

- Worker: coordinator
- Attempt: 手動確認 01
- Outcome: completed
- Execution Repository: awop-runner
- Updated At: 2026-12-15T12:54:50Z

## 実行結果

Java・Kotlinのパッケージと明示importを解析し、別名呼出しと同名候補を区別して4版の表示を確認した。 [担当者の検証記録](./20261215T124827Z-slot-2-attempt-01.md)

## 変更Path

`crates/awop-runner/src/analysis/` の `jvm/`、`mod.rs`、`multilingual/mod.rs`。

## 検証

Runnerの解析56件成功、2件除外。通常の解析処理に読み取り専用の合成Git入力を与え、JavaとKotlin各1組を専用DBから履歴HTTPとWebまで2件ずつ照合。

## Findings

Javaは5行目、Kotlinは4行目でapp/Mainのrunからlib/Storeのsaveを参照。別パッケージのStoreへ向かわず、読み込み1件、呼び出し1件、未解決1件を各4版で維持した。

## Follow-up

端末の実登録は行っていない。履歴の変更は試験用。型推論が必要な参照は確定しない。
