# Finalizer安全判定のエラー整理

- Force Push・Merge禁止などの安全判定について、独自Errorの生成と発行元登録を廃止し、理由ごとの通常のErrorと同一性判定を使用した。Routeが返す拒否コードとHTTP状態は維持した。
- 不正な指示でRemote操作しないこと、失敗後の安全停止と、同じ文言の外部Errorを拒否理由と誤認しないことを確認した。
- Mock Remoteを使う関連テスト62件、対象Lint・型検査、差分空白検査が成功した。内部Errorの独自name／codeは削除した。
- 実Git・実DBとブラウザの確認は最終段階に残る。Commit・Pushは行っていない。
- 追加でRunner向けRouteを確認し、実際のForce Push拒否は409と従来のコード、同じコードを装った外部Errorは503になることをテストした。対象型検査・Lintも成功した。
