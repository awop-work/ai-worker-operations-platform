# Task状態の検証エラー整理

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T23:30:40Z

## 実行結果

Task状態・内部工程の検証から、実装側で識別情報が使用されていない専用エラー生成と送出専用関数を削除し、通常の `Error` を直接送出する形にした。状態の許可値、入力拒否と固定メッセージを維持した。例外を投げるProxyからの内部情報が出ないことも確認した。

## 変更Path

- `src/control-server/task-assignment/task-state-contract.ts`
- `tests/unit/awop-04-01-D0-task-state-process-contract.test.ts`

## 検証

- 分離コピーで `npm run typecheck:run`、変更PathのLint、状態遷移・取消を含む関連テスト52件が成功、skip なし。
- 反映後、対象2ファイルが検証したコピーと一致し、`git diff --check` が成功。
- 全体の実DB検証は未実施。

## Findings

- エラーのcode、field、name、identityは変更し、固定された安全なmessageを維持した。登録された各Repository内に削除した識別子の実装上の利用は見つからなかった。

## Follow-up

- 対象変更を独立レビューし、関連するDB検証と全体のエラー整理を続ける。
