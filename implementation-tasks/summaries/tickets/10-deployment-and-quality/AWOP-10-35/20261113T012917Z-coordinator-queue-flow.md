# キュー登録・再登録の整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 変更・局所検証済み。
- Execution Repository: control-plane

## 変更

キュー受入判定に使われない世代値の引数と、再登録の重複した末尾追加処理を削除した。世代の事前確認とロック取得後の再確認、受入判定、更新の順序は維持した。

## 検証

キューの順序・受入・スケジューリングに関する35件、Control Plane テスト用 TypeScript 型検査、対象ファイルの Lint、`git diff --check` が成功した。実 DB の受入・競合検証は最終確認に残す。
