# 契約バージョンとTask Group表示元の中継を整理

- 実利用のない契約バージョンの`createVersion`／`updateVersion`／`deleteVersion`を削除した。使用中の`create`、追記処理、既存Versionの更新・削除を拒否する境界は維持した。
- Task Group表示元では使用中の`fromServerOwnedSource`が正規化を直接実行し、内部の`adapt`中継を廃止した。発行元の検証とProject／Groupの同一性確認は維持した。
- 対象Unit 37件、対象ソース・Integrationソースの型検査、ESLint、差分チェックが成功。実DBの検証は最終段階に残る。
- 変更後Source SHA-256：契約バージョン `f236576789b41f185242825f1eed78f03eec4ea075207853c024c0f2a100c683`、表示元 `1ef3dbb1da1ee8bd59cc77b5e537497ebafff6214b78adee0868402ed1e60613`。
