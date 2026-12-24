# AWOP-17-18-C18 実行Summary

- Worker: Coordinator
- Attempt: 01
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-12-23T09:10:47Z

## 実行結果

[Web #80](https://github.com/awop-work/awop-web/pull/80) の `f242c2d495d1` と [Control Plane #214](https://github.com/awop-work/awop-control-plane/pull/214) の `f451105c10a1` で、完了済みの改善解析と評価の4指標を照合した。

## 変更Path

- `src/app/improvement-proposals/Proposals.tsx`、`src/app/improvement-proposals/use-proposals.ts`、`tests/improvement-proposals/interaction.test.tsx`

## 検証

- `npm run test:ui` は929件合格。型検査、対象のESLint、`git diff --check` も合格した。
- [専用DBと隔離Runnerによるサーバー側の検証](../AWOP-17-18-C17/20261223T090122Z-coordinator-attempt-01.md)で記録したHTTP応答を、同じProjectと予約を指定したWebの操作試験に入力した。元の評価期間と集計時点を確認し、共通契約で3応答を検証した。

| 表示項目 | 初回 | 見逃しの根拠を取消し | 検証全体を失効 |
| --- | --- | --- | --- |
| 見逃し率 | 50%（1件／2件） | 0%（0件／1件） | 算出不可（0件／0件） |
| 誤った差し戻し率 | 50%（1件／2件） | 50%（1件／2件） | 算出不可（0件／0件） |
| 未確認率 | 16.7%（1件／6件） | 16.7%（1件／6件） | 16.7%（1件／6件） |
| 正誤を確かめられた割合 | 80%（4件／5件） | 60%（3件／5件） | 0%（0件／5件） |

## Findings

- 実応答を使った画面試験4件に合格した。管理権限を失った場合と別Projectを開いた場合は古い集計が消えた。再取得前の応答が後から届いても3件／5件の表示は変わらなかった。再照会によるPOSTは0件だった。
- 元の未確認1件と、達成・未達を判定したが正誤を確定できない件数を区別した。比率は小数第1位まで、評価期間は予約時のタイムゾーン、集計日時は閲覧環境のタイムゾーンで表示する。

## Follow-up

2台の実機Runnerによる改善提案はAWOP-17-18-C10で確認する。
