# Runner配布URLの条件整理

- 配布URLの接続先、認証情報、Query・Fragment、成果物Pathの検査を分けた。判定順と不正URLの拒否は維持した。
- 変更前後で有効なManifestと、不正な接続先・認証情報・Query・Fragment・Pathを確認した。対象テスト、型検査と差分チェックが成功した。
- 配布物を用いる最終検証は残る。
