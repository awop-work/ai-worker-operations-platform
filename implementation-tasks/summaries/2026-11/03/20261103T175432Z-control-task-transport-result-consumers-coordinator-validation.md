# Control Plane Task Transport 追加検証

- 対象: control-task-transport-result-consumers-20261104
- 担当: Coordinator
- 結果: 対象限定の検証成功。統合と最終確認は未完了。

## 内容

Protocolの現行ソースを一時領域にビルドし、Control Planeの2ルートと既存テストを、その成果物を参照する一時設定で検証した。依存の固定値、lockfile、既存のnode_modulesは変更していない。

## 検証

- ProtocolのTypeScriptビルド: 成功。
- 対象2ルートと既存Unit Testを含むTypeScript型検査: 成功。
- 既存のTask Transport Unit Test: 25件成功、失敗・skipなし。Auth、stale、異常入力、例外分類を含む。
- 対象ルートの合成応答確認: 200、204、400、401、409、503を確認。
- 初回の一時実行は拡張子なしImportを解決できず起動失敗。既存のjiti登録を追加して再実行し、上記25件が成功。

## 対象Snapshot

- Protocol `runner-api/task-transport.ts`: SHA-256 `ddc0b1abd67727921144b4733e54b71b602ebf8b32de982d98d13420f284f9af`
- Control Plane `src/app/api/runner/v1/messages/route.ts`: SHA-256 `606f49abb348fc3490c47bca36b8c7873730e5c8834ed7de829ae69a2e71b7da`
- Control Plane `src/app/api/runner/v1/commands/claim/route.ts`: SHA-256 `af0fc273217541cad8795aa1f5f96f85ccaf57994310e2b08e105db1db4ad590`
- Control Plane `tests/unit/awop-05-11-c1-task-transport.test.ts`: SHA-256 `124829e8fe74766f98b5a96c4f81fe7ddb35aa9981d4c78c6b29fe0412c78a55`

## 未確認

実DB・実通信を含む統合検証と最終Snapshotの検証は後続。通常の固定依存は現行Protocolの変更をまだ含まないため、今回の一時解決は通常の依存解決成功を意味しない。レビュー結果は別途確認する。
