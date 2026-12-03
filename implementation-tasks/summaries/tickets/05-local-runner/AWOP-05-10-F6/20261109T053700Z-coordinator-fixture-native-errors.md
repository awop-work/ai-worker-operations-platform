# Runner試験用Fixtureのエラー整理

- 対象: AWOP-05-10-F6、AWOP-05-11-C6-R8、Runner
- Runtime、Credential境界、VM境界の3 Fixtureで独自エラー生成と不要になった型を取り除き、標準の`Error`を使うようにした。Runtimeの読み込み失敗と実行失敗は処理境界で区別する。
- Test-only条件と安全停止を維持した。外部から渡された例外を参照せず、実行途中の失敗後にも一時状態とタイマーが片付くことを確認した。
- テスト用TypeScriptのコンパイル、Runtimeの非実機テスト6件、VM起動条件テスト1件、差分チェックが成功した。型の整理前後で生成JavaScriptが同一であることも確認した。独立レビューで具体的な回帰は見つからず、追加の失敗・cleanup確認を反映した。
- 実Git、Native、socket、ブラウザの最終検証は未実施。コミット・PR作成は行っていない。
