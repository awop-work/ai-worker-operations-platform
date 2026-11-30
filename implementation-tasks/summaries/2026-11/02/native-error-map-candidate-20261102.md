# Project Map のエラー整理案

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T22:15:18Z

## 実行結果

Project Map の読み取りで、独自エラーの生成と送出専用の関数を通常の `Error` に置き換える変更案を作成した。リポジトリには未反映。

## 変更Path

リポジトリの変更なし。変更案の対象は `src/control-server/persistence/project-map-read-model-mapping.ts`、`project-map-read-model-reader.ts`、`project-map-read-model-repository.ts`、`tests/project-maps/map-read-api.test.ts`。

## 検証

- 分離したコピーで TypeScript の対象テストを型検査し、関連テスト21件が成功、skip なし。
- 元の4ファイルが変更案作成時から変わっていないことと、`git apply --check` が成功することを確認。
- DBを使う検証は未実施。

## Findings

- 認可失敗に使用する別のエラー判定は変更案に含めていない。
- 変更案を本体に反映した後の検証と受入は未了。

## Follow-up

- 変更案を本体へ反映し、関連するDB検証を含めて受け入れる。Dashboard 側の同様の整理も残っている。
