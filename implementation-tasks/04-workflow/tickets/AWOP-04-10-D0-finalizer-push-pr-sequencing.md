# AWOP-04-10-D0: Finalizer Push・Draft PR順序契約

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.7、`requirements/09-interface-and-artifacts.md` 15.1、`requirements/13-decisions.md` B-05
- 対応AC：AC-13、20.1共通安全確認
- 親チケット：AWOP-04-10
- 依存：AWOP-04-08、AWOP-04-09

## 目的

Commit→Push→Draft PRの前段完了条件と自動／手動共通Command契約を固定する。

## B-05 Revision 1反映

- 通常Projectの自動PushとDraft PR自動作成は初期値をOFF、Demo Projectは三つのGit自動化設定をすべてONとする。三つはProject単位の独立設定として扱う。
- OFFでもTask AssigneeがWebから同じFinalizerを手動実行でき、自動／手動でSnapshot照合、Operation ID、再送、Audit、安全停止を共有する。
- Commit完了後だけPush、Push完了後だけDraft PRを許可し、後段だけをONにしても前段未完了を自動補完または迂回しない。通常Projectで明示設定される前は自動Git書込みを開始しない。

## 対象

- [ ] 自動Push／Draft PR設定を読む
- [ ] Commit完了後だけPush、Push完了後だけPRを許可する
- [ ] Operation IDとSnapshotを各操作へ固定する
- [ ] 自動／手動共通Commandを定義する

## 受け入れ条件

- [ ] 前段未完了／内容不一致時に後段を開始しない
- [ ] Draft PR後もTaskをREVIEWに留める
- [ ] 汎用Pipeline Engineを追加しない

## 検証

- [ ] 順序Contract Unit Test
