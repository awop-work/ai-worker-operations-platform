# Dashboard のエラー整理案

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T22:21:07Z

## 実行結果

Dashboard の読み取りで、独自エラーの生成と送出専用の関数を通常の `Error` に置き換える変更案を作成した。リポジトリには未反映。

## 変更Path

リポジトリの変更なし。変更案の対象は `src/control-server/persistence/project-dashboard-read-model-` で始まる `contract.ts`、`mapping.ts`、`reader.ts`、`map-mapping.ts`、`integration-mapping.ts`。

## 検証

- Project Map の変更案と合わせた分離コピーで `npm run typecheck:run` が成功。
- 対象の単体テスト71件が成功、skip なし。
- 元の5ファイルが変更案作成時から変わっていないことと、`git apply --check` が成功することを確認。
- DBを使う検証は未実施。

## Findings

- 読み取り失敗時に固定メッセージを返す処理を維持する変更案とした。
- 変更案を本体に反映した後の検証と受入は未了。

## Follow-up

- 変更案を本体へ反映し、関連するDB検証を含めて受け入れる。
