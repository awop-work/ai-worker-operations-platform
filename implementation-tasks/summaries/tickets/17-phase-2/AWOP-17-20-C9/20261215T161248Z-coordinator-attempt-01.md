# AWOP-17-20-C9 開発チームの所属変更とバックアップ通知の表示の確認

- Worker: coordinator
- Attempt: 手動確認 01
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-12-15T16:12:48Z

## 実行結果

開発プロジェクトの参加者向けに、通知あり・なし・閲覧不可と、参加を取り消した後の表示を確認した。 [担当者の検証記録](./20261215T160955Z-slot-3-attempt-01.md)

## 変更Path

`tests/backup-notifications/page.test.tsx`

## 検証

型検査、画面試験10件、差分検査に成功。退会・除外後の再取得中と403応答後は、直前の内容も表示しない。

## Findings

既存画面は通知APIの応答だけで表示を判断している。問い合わせの閲覧権限は変更していない。

## Follow-up

実際の所属に基づく判定と専用DBからの結合確認はサーバー側で行う。
