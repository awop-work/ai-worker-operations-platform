# AWOP-02-11: 担当Taskを指定した計画見直し

- 状態：DONE
- 優先度：P2
- 見積もり：未確定
- 依存：AWOP-02-10

## 目的

本人の担当Taskだけを指定して、承認済みTask Contractの範囲内でAIへ計画見直しを依頼する。2026-10-01の利用者決定により追加Role廃止とは別Ticketで扱い、今回は着手しない。

## 現在の不足

RequestPlanControlRevisionInputとWeb Plan Routeに対象taskIdがない。現行full-Plan会話はRequesterのRunnerへ送る。Conflict Adapterはdecision.taskIdの存在を確認するが、revision呼出へ渡さない。既存Supervisorのchild-task replanはWorker提案の子Taskを扱い、既存担当Taskを利用者が指定する汎用経路ではない。

## 開始前に確定する境界

対象Taskの永続Assigneeと認証済み主体・Runnerを一致させる。別人のTaskを含むPlan全体へ許可を広げない。Web／CLIの対象入力、Runner request／resultの対象binding、適用時の状態・Version・競合・restore generation・Contract再承認を定める。Protocol、Runner、Control Plane、Webの所有境界とWrite Scopeを分解してからREADYへ進める。実装方法や新しいWire Contractは未決定。

## 受け入れ条件

- [ ] 追加のTASK_PLANNERを要求せず、本人の指定Taskだけを見直せる
- [ ] 別Task／他人／別Project／失効／Viewer／古いVersionを拒否する
- [ ] 結果適用時にも対象と許可範囲を再検査し、Contract変更はRequester再承認を経る
- [ ] 最小の対象検証とOwner Repositoryの統合検証が成功する

## Evidence

AWOP-02-10-C1 attempt-03 Reportの経路調査。設計・実装・検証は未着手。

## 利用者による完了確認（2026-10-07）

利用者の「残る対象は指定9件で、その他は完了済み」という明示確認を根拠に、正式状態をDONEへ同期した。過去の実装・検証・attempt記録は当時の履歴として保持する。今回、新しい実装・テスト・受入Evidenceを作成したものではない。残作業・再Dispatch候補から除外する。
