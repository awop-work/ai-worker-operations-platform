# Control Plane 統合型検査

- 対象: Protocol のローカルビルドと、認証・Request、Worker Task Proposal、Validator の作業中差分。
- 検証: 隔離スナップショットで `npm run typecheck:control-plane-tests` が成功。Protocol の契約結果型に対応した生成物を使用した。
- 対象ファイルの SHA-256: Worker Task Proposal Integration `2289986fd835ea7cb419d9db8f8291c0fdbf41f89e7ea0319cc3ff73b2f251dc`、関連 Integration Test `07a4206ad572631fd977963c21016a88cbe32bd66c9f1ec9781fb8526bc2ae06`、Supervisor Proposal `3e9a63424d02450231b6ef6cbca7f621a383becfaf55009c37f68db22271b6b0`、Implementation Worker Result `1919cc7ecf95aadc30b71978cb96abac2aa0cb96c37fcc136cc3e0d0b1598b21`、認証テスト `3d1153e90af5c26160049c6ad267a7a7ed9f03c46acbcb20ed42e755fcde20eb`、本番構成テスト `9e366a250d4e4b6924b34872062da3dc59c34a33d34ed6b538ffc414af726611`。
- 留保: 実 DB・IPC・ブラウザは最終バッチで実行する。依存の lockfile は更新せず、公開 Protocol の配布版による新規インストールは未検証。
