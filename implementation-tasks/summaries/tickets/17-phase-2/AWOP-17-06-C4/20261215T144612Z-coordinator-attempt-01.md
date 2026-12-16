# AWOP-17-06-C4 Runner設定と置き換えの導線の確認

- Worker: coordinator
- Attempt: 手動確認 01
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-12-15T14:46:12Z

## 実行結果

本人メニューでの改名と、セットアップでの新規登録・置き換えを確認した。 [担当者の検証記録](./20261215T125807Z-slot-3-attempt-01.md)

## 変更Path

`src/app/current-user/`、`src/app/runner-settings/`、`src/app/runner/setup/`、`src/browser/api-client.ts` と対応する試験。

## 検証

画面とAPIの134件、型検査とLintが成功。共通APIの固定版を切り替えた後、Markdownを含む238件もすべて成功した。

## Findings

発行だけでは旧登録を消さず、一覧を再取得し、旧IDの消失、新ID、表示名を照合する。改名の競合時に別の登録を変更しない。

## Follow-up

実機での登録、専用DBの失効、候補からの除外と実行中の履歴の照合はAWOP-17-06-C6で行う。
