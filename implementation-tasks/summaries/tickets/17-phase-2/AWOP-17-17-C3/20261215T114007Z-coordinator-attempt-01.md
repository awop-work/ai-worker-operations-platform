# AWOP-17-17-C3 Goの宣言と参照の確認

- Worker: coordinator
- Attempt: 手動確認 01
- Outcome: completed
- Execution Repository: awop-runner
- Updated At: 2026-12-15T11:40:07Z

## 実行結果

Goのパッケージ別名、同名の変数、インターフェース経由を区別した。4版で読み込み1か所と呼び出し3か所を表示し、未解決の3か所を保った。 [担当者の検証記録](./20261215T113603Z-slot-1-attempt-01.md)

## 変更Path

`crates/awop-runner/src/analysis/` の `go/`、`mod.rs`、`multilingual/mod.rs`。

## 検証

解析試験46件成功、2件除外。合成した固定Git入力から下書きと再送を確認し、専用PostgreSQL 16、履歴API、Webで初版、改名、変更、変更なしの版を照合した。

## Findings

同一の呼び出し元・先の複数行を一つの関係に記録するため、初めの試験は位置数と関係数を混同して失敗した。両方を検査し、6行目と9行目の位置も4版で一致した。

## Follow-up

モジュール名を推測せず、入力から一意に決まるパスだけを確定する。外部依存の取得・対象コード実行は行っていない。
