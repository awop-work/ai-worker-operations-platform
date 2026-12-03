# 未使用Fixture別名の整理

- Control PlaneのFinalizer内部型別名とFixtureの未使用別名、RunnerのmacOS Fixtureの未使用別名3件を削除した。呼出元が使用する既存の本体とFixture ID・Labelは保持した。
- Control Planeの関連範囲とRunnerテストのTypeScript型検査、Control Planeの対象ESLintが成功した。反映後に4ファイルの一致と両Repositoryの`git diff --check`を確認した。実機Fixtureの実行は最終検証に残る。
