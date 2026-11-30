# Request状態の入力判定整理

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-02T01:25:44Z

## 実行結果

Requestの状態と担当者を、例外を発生させて識別する代わりに既存の判定関数で直接検証するようにした。入力失敗の項目名と状態遷移の判定順は維持した。不要になった専用エラーと、その呼び出し元がないparse関数を削除した。

## 変更Path

- `src/control-server/request/request-state.ts`
- `src/control-server/persistence/request-repository-input.ts`
- `tests/unit/request-repository.test.ts`

## 検証

- 本体と一致する検証用コピーで関連テスト102件、型検査、Lintが成功。無効な担当者と状態に対応する失敗項目を追加確認した。
- 反映した3ファイルが検証用コピーと一致し、`git diff --check` が成功。
- 今回の変更後の実DB検証は未実施。

## Follow-up

- 残るエラー処理と横断検証を続ける。
