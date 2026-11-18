# Request と子 Task 提案の内部別名整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 変更・局所検証済み。
- Execution Repository: control-plane

## 変更

再承認の内部 Port と Request API は `requestReapproval`、子 Task 提案は `submit` に統一し、同じ処理への別名と中継関数を削除した。不要な識別子変換の中継も削除した。並行・順次の重複提案が共有する予約状態と、認可・失敗時の処理は維持した。

## 検証

Request・再承認・Conflict Gate・子 Task 提案の単体および模擬結合143件、Control Plane テスト用 TypeScript 型検査、対象ファイルの Lint、`git diff --check` が成功した。実 DB を使うテストは最終確認に残す。
