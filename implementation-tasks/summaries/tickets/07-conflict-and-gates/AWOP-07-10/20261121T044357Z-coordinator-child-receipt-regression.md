# AWOP-07-10 子Task受領の回帰調査

- Worker: `coordinator`
- Attempt: 手動調査
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-21T04:43:57Z

## 実行結果

手動Product DBゲートに残る子Taskの受領失敗を調べた。旧実装で認めていた親子に限った予約共有の例外が、Control Plane #91の受領処理統合で脱落している。

## 変更Path

- 製品とテストの変更なし。

## 検証

- 既存の手動CIと使い捨てPostgreSQLの実行結果を照合した。従来・縮小ビルドともに同じ子Task受領で `CLAIM_RESERVATION_INELIGIBLE`、対象7件中6件成功。
- `git show` と `git grep` で子Task受領を導入した `e173006`、統合前の `350dcaf^`、統合を行った `350dcaf` と現在の実装を比較した。旧実装の再実行は未実施。

## Findings

- AWOP-07-10は依存先の子Taskの完了待ちになる親TaskのWAITINGと既存のChange Reservation保持を求める。REQ-06の§9.4は一般の別Task受領条件を定める。 [AWOP-07-10](../../../../07-conflict-and-gates/tickets/AWOP-07-10.md) [Task受領要件](../../../../../requirements/06-task-assignment.md#94-待機中のtask)
- `350dcaf^` の `src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-awop07.ts` は、同一Project・Plan、確定済み提案が示す親Execution、FINISH_TO_START依存、親子の状態、親予約への範囲包含を確認した場合に限り、重なるWRITEの子Taskを通した。依存待ちの親がLeaseを取得していない経路も、永続化済みの引き継ぎを調べていた。
- `350dcaf` で統合した `src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts` は、同一担当者のWAITING判定で例外を参照せず、その先の予約判定でも親子関係を参照しなくなった。既存テストは正規の子Taskの成功と無関係なTaskの拒否を同じケースで確認する。 [統合PR #91](https://github.com/awop-work/awop-control-plane/pull/91) [Product DBゲート](https://github.com/awop-work/awop-control-plane/actions/runs/44847285901)

## Follow-up

- Control Planeの受領処理で、永続化された親子関係に限る例外を復元する作業を別途扱う。正規の子Taskの成功と無関係なTaskの拒否を既存の実DBゲートで確認する。
