# Credential境界テストのエラー整理

## 変更

RunnerのC1 macOS Credential境界テスト用Fixtureで、入力拒否時の独自エラー生成と識別を削除し、既存の安全なメッセージを使う組み込みの`Error`に置き換えた。関連テストはメッセージを確認し、ほかのFixtureの識別テストは維持した。入力条件、署名・Credential境界の処理、製品コードは変更していない。

## 検証

- 現在のRunnerとProtocolの入力に一致する隔離環境で、製品・テストの型検査が成功した。
- Credential Fixtureのテスト6件と、残るFixtureの識別テスト1件が成功し、失敗・スキップはなかった。
- 反映前に入力と差分の一致を確認し、反映後の`git diff --check`が成功した。変更したIntegration TestはRunner CIのIntegration実行対象に含まれる。

Native・実Gitなどの横断検証は、残りのコード変更後に実施する。正式署名や実Keychainを使う検証は今回の局所テストには含まれない。Commit、Push、公開は行っていない。
