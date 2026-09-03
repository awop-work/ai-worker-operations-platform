# AWOP-08-04-R5: PR #78 main競合解消

- 状態：BACKLOG
- 優先度：P0
- 見積もり：0.5人日（PR競合解消）
- 種別：PR競合解消追補
- 対応要件：`requirements/08-maps.md` 節13.6〜13.9、`requirements/09-interface-and-artifacts.md` 節16.4
- 対応AC：AWOP-08-04親TicketのAC-09
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R3、AWOP-08-04-R3-F1、AWOP-08-04-R4

## 目的

PR #78のR3／R4レビュー修正を保持したまま、最新`main`（Coordinator確認時点の`origin/main`）との親Ticket Markdown競合を解消し、PRの進捗と受入Evidenceを失わないHeadを作る。

## Write Scope

- `implementation-tasks/08-maps/tickets/AWOP-08-04.md`
- `implementation-tasks/summaries/AWOP-08-04-R5/`（新規Summaryのみ）

作業対象BranchはPR #78の発生元Head Branch、統合先は`main`とする。R4のProduct code、Migration、既存Summary、別PRの変更は触らない。

## 対象

- [ ] `origin/main`とPR #78 Headの`AWOP-08-04.md`競合を、両方のCoordinator Review／進捗Evidenceを確認して解消する
- [ ] R3、R3-F1、R4の完了状態と、親Ticketを未完了として保持する根拠を失わずに統合する
- [ ] 競合解消後のPR Headを対象にMarkdown／差分整合性を確認し、Summaryへ記録する

## 対象外

- R4 Product code、Schema／Migration、Integration Testの追加修正
- 親Ticketの受入条件や要件の変更、進捗の推測による完了化
- PRの自動Merge、Force Push、別PRの競合解消

## 受け入れ条件

- [ ] `implementation-tasks/08-maps/tickets/AWOP-08-04.md`の競合が解消され、unmerged pathがない
- [ ] main側の最新進捗とPR #78側のR3／R4 Review Evidenceが両立し、R4未受入なら親Ticketを`IN_PROGRESS`として保持する
- [ ] 変更が本TicketのWrite Scope内で、PR #78の発生元Branchへ保持されている
- [ ] `git diff --check`とTicket Markdownの整合性確認が成功する

## 検証

- [ ] `git merge-tree`または同等のmainとの競合確認
- [ ] `AWOP-08-04.md`の親子状態、Coordinator Review、R3／R4 Evidence確認
- [ ] `git diff --check`

## 実装メモ

Coordinator確認時点では`origin/main`とPR #78 Headの競合は`implementation-tasks/08-maps/tickets/AWOP-08-04.md`の1件。R4のProduct codeをこのTicketへ混ぜず、R4受入とCommit後に競合解消を開始する。
