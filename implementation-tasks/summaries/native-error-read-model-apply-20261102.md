# Dashboard・Project Map のエラー整理

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T22:22:40Z

## 実行結果

Dashboard と Project Map の読取処理に、不要な独自エラー生成と送出専用関数を通常の `Error` に置き換える確認済み差分を反映した。認可失敗の判定と読み取り失敗時の固定メッセージは維持した。

## 変更Path

- `src/control-server/persistence/project-dashboard-read-model-contract.ts`
- `src/control-server/persistence/project-dashboard-read-model-mapping.ts`
- `src/control-server/persistence/project-dashboard-read-model-reader.ts`
- `src/control-server/persistence/project-dashboard-read-model-map-mapping.ts`
- `src/control-server/persistence/project-dashboard-read-model-integration-mapping.ts`
- `src/control-server/persistence/project-map-read-model-mapping.ts`
- `src/control-server/persistence/project-map-read-model-reader.ts`
- `src/control-server/persistence/project-map-read-model-repository.ts`
- `tests/project-maps/map-read-api.test.ts`

## 検証

- 分離コピーで `npm run typecheck:run` と関連テスト71件が成功、skip なし。
- 反映後、上記9ファイルが検証したコピーと一致し、`git diff --check` が成功。
- DBを使う検証は未実施。

## Findings

- 変更箇所以外に既存差分があるため、それらを維持した。
- 本作業全体の受入は未了。

## Follow-up

- 関連するDB検証と残るエラー整理・受入を進める。
