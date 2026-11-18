# Runner Repository setup の変更後検証

設定処理と Repository identity の unit test を隔離した一時ディレクトリでコンパイルして実行し、28件すべて成功した。失敗・skip はない。次の4ファイルは、実行前後の SHA-256 が一致した。

- setup source: `de723ec946784cd362b175e5bfff2ab25344b9f4b511f94c34f326ccc6d45f0b`
- identity source: `d0ae585c1fcf46332fdde7af8e03dc5903b4f2febefbbd740737d588c332379c`
- setup test: `163a11430ecf37cdbeeca2f8b08eb1b13cb70bc8bf68af6d5fe51b0715da47b9`
- identity test: `6e6233d3616602ed01ae5a722fed61265fcfc1068e8cecadae5f031b97ac5341`

実 Git、Keychain、native UI、socket、integration は対象外であり、最終統合検証に残る。
