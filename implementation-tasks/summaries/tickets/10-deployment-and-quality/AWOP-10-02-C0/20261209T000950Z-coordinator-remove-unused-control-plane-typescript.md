# AWOP-10-02-C0 旧Control Planeの未使用実装を削除

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-09T00:09:50Z

## 実行結果

旧Next.jsビルドを撤去したControl Plane候補で、残るTypeScript試験やスクリプトから到達しない旧実装72ファイルを削除した。48ファイルは旧Next.jsのHTTP入口、24ファイルは旧業務ロジックと試験専用ヘルパー。候補treeは `3aa86c54aad02cd246d99a078041c033813bedeb`。

## 変更Path

- `src/app/api/` の旧ルーティング48ファイル。
- `src/control-server/` と `src/shared/` の旧TypeScript 24ファイル。
- `tsconfig.repository-remaining.json` の削除済みファイル参照14件。

## 検証

- `a54a1b1e` のTypeScript importグラフと残るスクリプト・CI・設定で対象を確認した。登録済みのWeb、Runner、Protocolと中央の配布定義から対象への直接参照はなかった。
- `tsc --showConfig` で残るコンパイル入口を確認。`git diff --cached --check f9c1ecf` が成功した。候補パッチのSHA-256は `8ef892bbac7893b23f246e64173536fc0925ecf5735bc3cffe050b3b8f781df8`。

## Findings

- 残る旧試験には、旧TypeScript実装への参照がある。候補でGitHub ActionsとStaging配布は未実行。

## Follow-up

- 残る旧試験をRustの提供経路へ移した単位で、依存する旧実装も削除する。
