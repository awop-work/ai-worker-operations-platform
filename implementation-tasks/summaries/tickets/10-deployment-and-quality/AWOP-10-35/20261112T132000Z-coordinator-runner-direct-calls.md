# Runner の中継整理

- Task: AWOP-10-35
- Worker: coordinator
- Execution Repository: runner

## 変更

Artifact の検査・編集と LaunchAgent で、未使用または同じ引数を渡すだけの生成関数を削除し、既存の実装を直接呼ぶようにした。検査、隔離、サービス起動・停止の処理は変更していない。

## 検証

- 関連 Unit Test: 157 件成功、skip なし。
- 製品・テストの TypeScript 型検査と `git diff --check`: 成功。
- 削除した内部 export の参照と反映済みファイルを確認した。
