# 再承認の照合と内部 Port の整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 変更・局所検証済み。
- Execution Repository: control-plane

## 変更

前の承認版、保留版、新しく保存した版に共通する Project・Request・Requester・Contract Root の照合を一つにまとめた。承認レコードの照合と失敗時の区分、照合順は維持した。使用先のない内部 Port の別名を削除して正規の操作名に統一し、子 Task 側の呼び出しも更新した。例外をそのまま再送出するだけの処理も削除した。

## 検証

対象の再承認・子 Task 提案の23件、Control Plane テスト用 TypeScript 型検査、対象ファイルの Lint、`git diff --check` が成功した。実 DB とブラウザの検証は最終確認に残す。
