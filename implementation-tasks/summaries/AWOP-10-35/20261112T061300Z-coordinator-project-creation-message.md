# プロジェクト作成時の入力エラー整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 局所変更済み
- Execution Repository: web

## 実行結果

プロジェクト入口と切替画面で、入力エラーの表示だけを目的に `Error` を作る処理を除いた。既存の表示文とAPIエラーの表示分類を維持し、表示する文字列を状態として保持する。

## 変更Path

- `src/app/project-entry/project-entry.tsx`
- `src/app/project-switcher/ProjectSwitcher.tsx`

## 検証

- Webの型検査と変更ファイルのLint: 成功。
- 対象の既存render test: 10件成功、skipなし。
- 変更ファイルの `git diff --check`、検証コピーと実ファイルの一致: 成功。
- ブラウザー実操作は横断最終検証で行う。今回の変更に対応する個別の入力操作テストは追加していない。
