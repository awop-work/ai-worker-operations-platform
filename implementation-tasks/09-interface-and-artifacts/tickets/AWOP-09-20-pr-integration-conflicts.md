# AWOP-09-20: 未統合PRのmain競合解消

- 状態：BACKLOG
- 優先度：P0
- 見積もり：8人日（子Ticket合計）
- 対応要件：`requirements/10-deployment-and-quality.md`、AWOP-09-19受入済み成果
- 対応AC：AWOP-09-19の受入条件と各Repositoryの既存CI
- 依存：AWOP-09-19（DONE）

## 目的

AWOP-09-19までの受入済み差分を、各Repositoryの現在のmainと矛盾なく統合可能な状態へ戻す。

## 対象

- [ ] [C0 仕様PR #193](./AWOP-09-20-C0-spec-pr193-conflict.md)の競合解消
- [ ] [C1 Control Plane PR #102](./AWOP-09-20-C1-control-pr102-conflict.md)の競合解消
- [ ] [C2 Runner PR #38](./AWOP-09-20-C2-runner-pr38-conflict.md)の競合解消

## 対象外

- 2026-09-27の要件更新 `9181b82` をRuntimeへ実装する作業（AWOP-09-21）
- PRのMerge、mainへの直接Commit、受入済み機能の削除

## 受け入れ条件

- [ ] 3件の子Ticketを受入後、PR #193、#102、#38が現在のmainへ競合なく統合可能である
- [ ] 競合解消でAWOP-09-19の受入条件、認可・DB・Runner境界が後退しない
- [ ] 関連CIと必須の局所検証を確認し、PR上に残る未確認事項を記録する

## 検証

- [ ] 各子Ticketの差分、競合解消内容、局所検証
- [ ] 3件のPRのHead、mergeable、CI

## 実装メモ

各子Ticketは元PRのHead Branchで修正する。Web PR #12とProtocol PR #8は現時点で競合がないため対象に含めない。main更新で新たな競合が生じた場合は、その時点の差分を確認する。
