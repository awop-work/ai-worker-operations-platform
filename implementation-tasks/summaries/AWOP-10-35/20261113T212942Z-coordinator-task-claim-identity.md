# Task TransportのClaim識別情報

- Claim recordのCommand・Operation・Project・Task・Execution識別子をひとまとまりとして検査するよう整理した。SessionとRestore Generationの検査、Payloadの扱いは維持した。
- 各識別子の不正時に後続の識別子とSessionを読まないテストを追加した。関連テストを変更前後で実行し、型検査、Lint、差分の形式検査が成功した。
