# AWOP-09-03: Project DashboardとTask画面

- 状態：TODO
- 優先度：P0
- 見積もり：14人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.2、[13](../../../requirements/13-decisions.md) B-03
- 対応AC：AC-03、AC-04、AC-07、AC-08、AC-14、AC-18
- 依存：AWOP-09-01、AWOP-03〜AWOP-08のRead Model、B-03

## 目的

利用者がTaskの状態、担当、待機理由、次の操作を一画面から判断できるようにする。

## 対象

- [ ] Project一覧、Task Board、Task Detailを実装する
- [ ] 表示状態、内部工程、Task Group、依存、Queue順、競合を表示する
- [ ] Runner、Human Gate、再開可否、Cancelの操作状態を表示する
- [ ] B-03のCancel後処理失敗では安全な理由Code、attempt数、最終試行日時、Task ID、Runner表示名と固定Titleを表示する

## 対象外

- 進捗率
- Task状態や受領可否のDomain判定

## 受け入れ条件

- [ ] WAITINGに理由、次の操作者、解除手順を表示する
- [ ] disabled操作に競合相手または不足条件を表示する
- [ ] 権限のない操作と他ProjectのTaskを表示しない
- [ ] B-03の失敗画面は「再試行」「手順を表示」だけを提供し、全段階完了まで新しいTask受領とAVAILABLE遷移を表示しない

## 検証

- [ ] Role別Component Test
- [ ] Task状態ごとの表示Test
- [ ] 再接続、再開可能、Cancel Reviewの画面Test
- [ ] B-03のCancel後処理失敗、再試行、PAUSED、AVAILABLE復帰条件の画面Test

## 実装メモ

表示用の変換はRead Modelへ寄せ、画面内でWorkflow規則を再実装しない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-03-C0](./AWOP-09-03-C0-project-task-read-ui.md) | 5 | AWOP-09-01、Read Model | TODO |
| [AWOP-09-03-C1](./AWOP-09-03-C1-waiting-actions-ui.md) | 5 | C0 | TODO |
| [AWOP-09-03-C2](./AWOP-09-03-C2-dashboard-role-state-tests.md) | 4 | C0、C1 | TODO |

合計14人日。C0→C1→C2の順で進め、Workflow規則はRead Model／Domainを正本とする。
