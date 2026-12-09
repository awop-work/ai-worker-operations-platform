# AWOP-09-21-C0 会話の公開直列化を7ケースで比較

- Worker: coordinator
- Attempt: 手動検証
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-12-05T05:28:09Z

## 実行結果

固定した旧TypeScript版 `11c5bc6` と同内容の会話直列化コードから、コマンド、結果、2種類の配送、3種類の配送応答の期待バイト列を取得した。合成ケース7件で変更前のRustとのJSON値は一致し、バイト順は異なっていた。Workerが同じ期待値をRustの公開5関数に適用し、代表7件の直列化を修正した。

## 検証

- 既存のTypeScriptビルドと合成データで、正常7件のバイト列を取得し、負の版番号7件をすべて拒否した。既存のRust比較バイナリで変更前のJSON値とバイト列を比較した。
- 変更後は `cargo test --locked --offline -j 2 -p awop-protocol --lib conversation_delivery` の2試験が通った。公開5関数の7ケースと負の版番号の拒否、既存の版番号の再送を確認した。対象ファイルの `git diff --check` も成功した。[Workerの報告](20261205T042214Z-slot-2-attempt-02.md)
- 現行ソースのライブラリをコンパイルし直して旧TypeScriptの出力と直接比較した。上記7件と安全停止の検証失敗1件はバイト列まで一致した。依頼受付のコンテキスト、契約草案、リポジトリ影響分析の3件はJSON値が一致し、入れ子のキー順が異なった。

## Follow-up

- 互換差を確認した入れ子3ケースを同じ修正・試験で扱う。新規結果の任意状態の順序、不対のUTF-16の公開入力、固定依存を使う配布版は別に照合する。
