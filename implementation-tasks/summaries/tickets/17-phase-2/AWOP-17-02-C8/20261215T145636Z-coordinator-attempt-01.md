# AWOP-17-02-C8 プロジェクト作成画面でのリポジトリ指定の確認

- Worker: coordinator
- Attempt: 手動確認 01
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-12-15T14:56:36Z

## 実行結果

初回作成と参加先の切り替えで、名前だけの作成とGitHub URL付きの作成を確認した。 [担当者の検証記録](./20261215T145421Z-slot-3-attempt-01.md)

## 変更Path

`src/app/project-entry/`、`src/app/project-switcher/`、`src/app/project-dashboard/`、関連試験と共通API固定版。

## 検証

共通契約8087d7c1を使用し、両画面とAPIの36件を再実行して成功。キーボード試験と型検査も成功。Lintは既存の警告9件。

## Findings

空欄ならURLを送らず、指定時は名前とURLを1回だけ送る。成功の201応答と対象を照合する。連携に失敗しても名前だけで作成し直さない。

## Follow-up

Webの合成試験で確認した範囲。サーバーでの初回登録と失敗時の無変更はAWOP-17-02-C4と専用DBで照合する。
