# Web内の不要な中継削除

- Project Settings、Request Center、Task Finalizer、DashboardのURL作成では、標準のURLエンコードを直接使用するようにした。Requestの状態表示と招待操作のエラー処理も、同じ関数へ転送するだけの中継を除去した。
- 実際の変更ファイルが検証した内容と一致することを確認した。関連Unit 73件、Webの型検査、変更箇所のLint、差分チェックが成功した。ブラウザを含む最終確認は未実施。
