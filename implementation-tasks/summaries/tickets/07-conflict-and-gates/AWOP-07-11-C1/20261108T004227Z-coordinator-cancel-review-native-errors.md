# Cancel Reviewのエラーと判定整理

- Worker: Coordinator
- Outcome: partial（直接反映。実DBを含む最終検証は未了）
- Execution Repository: control-plane
- Updated At: 2026-11-08T00:42:27Z

Cancel Reviewの独自エラーファクトリーを標準Errorへ置き換え、Remote Cancelの呼び出し元も更新した。Project不一致は他の観測失敗と区別して拒否し、外部から同じ文言のエラーを渡されても一致した観測として扱わない。Git操作の入力検査と対象種別の判定も整理した。

## 変更Path

- `src/control-server/task-assignment/cancel-review-state-machine.ts`
- `src/control-server/task-assignment/cancel-review-remote-handoff.ts`
- `tests/unit/awop-07-11-c1-cancel-diff-review.test.ts`
- `tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts`

## 検証

- 関連Unitテスト34件が変更前後とも成功し、skipはなかった。対象の型検査とLintが成功した。
- 判断、Remote Cancel側のエラー変換、Git操作の不正入力とProxyの読み取り順を含む31ケースで、変更前後の結果が一致した。内部エラーの独自name・codeは削除した。
- Project不一致と外部の観測失敗を区別するテストを追加した。反映前後のファイルと検証済み候補が一致し、`git diff --check`が成功した。

## Follow-up

- Cancel Reviewの実DBテストを、残るコード変更後の最終検証に含める。DB接続設定と対象ファイルの存在のみ確認し、まだDBには接続していない。
