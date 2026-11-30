# 確認コード入力検証のエラー整理

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T23:39:12Z

## 実行結果

確認コードの入力検証から専用エラーの生成と送出専用関数を削除し、通常の `Error` を直接送出する形にした。Repository側はエラーオブジェクトから失敗項目を取得する代わりに、検証する項目を明示的に渡す。既存の失敗項目と安全なメッセージを維持した。

## 変更Path

- `src/control-server/confirmation-code/confirmation-code-contract.ts`
- `src/control-server/persistence/confirmation-code-repository-input.ts`
- `tests/unit/confirmation-code-repository.test.ts`

## 検証

- 分離コピーで `npm run typecheck:run`、変更PathのLint、確認コード・招待の関連テスト46件が成功、skip なし。
- 無効な項目の識別と、expectedVersionの失敗時に従来どおりversionを返すことを確認。
- 反映後、対象3ファイルが検証したコピーと一致し、`git diff --check` が成功。
- 実DB検証は未実施。

## Findings

- 単純な置換ではRepositoryに伝わる失敗項目が失われるため、呼び出し元で項目を明示するよう修正した。
- 全体の認可・DB検証と受入は未了。

## Follow-up

- 確認コード・招待の実DB検証と独立レビューを含め、全体の確認を続ける。
