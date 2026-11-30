# Project Map の権限拒否の整理

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T22:38:08Z

## 実行結果

選択できないRepositoryを専用エラーで通知する代わりに、読取結果として明示した。既存の403応答と、その他の読取失敗時の503応答を維持した。既存の外部依存を模した入力による拒否判定も保持した。

## 変更Path

- `src/control-server/persistence/project-map-read-model-repository.ts`
- `src/control-server/persistence/project-map-read-model-reader.ts`
- `src/app/api/projects/[projectId]/maps/route-input.ts`
- `src/app/api/projects/[projectId]/maps/route-implementation.ts`
- `tests/project-maps/repository-view.test.ts`
- `tests/integration/project-maps/awop-09-19-c19-map-read.test.ts`
- `tests/integration/baseline-analysis-api/taskless-baseline-confirm.integration.test.ts`

## 検証

- 分離コピーで `npm run typecheck:run`、変更PathのLint、関連テスト21件が成功、skip なし。
- DBテストの型検査は成功したが、実DBテストは未実施。
- 反映後、対象7ファイルが検証したコピーと一致し、`git diff --check` が成功。

## Findings

- Repository選択処理は読み取りのみで、権限拒否時は後続の読取を実行しない。
- 対象全体のDB検証・受入は未了。

## Follow-up

- 専用Test DBでProject分離、権限拒否、世代不一致、選択結果を検証し、全体のエラー整理を続ける。
