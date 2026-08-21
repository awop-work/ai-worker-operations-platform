# C-01〜C-08 初期Release除外・代替動作対応表

正本は [`requirements/13-decisions.md`](../../requirements/13-decisions.md) 21.3 とする。この表は、ハッカソン後に決定するC項目を初期ReleaseのP0実装へ混入させず、正本に定められた安全側の代替動作、担当Ticket、検証入口を追跡するための索引である。

## 対応表

| ID | Release扱い | 決定項目 | 初期Releaseの代替動作（正本21.3） | P0担当Ticket（代替動作の責務） | 検証先（Test入口） | 予定Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| C-01 | 初期Release外 / P0実装対象外 | Map推定の確度ごとの自動判定閾値 | 機械的に確定できない判断はSupervisorまたはHuman Gateへ送る | `AWOP-08-05`（未確認・PROPOSEDの関連付けとSupervisor契約）、`AWOP-08-07`（Node不確定時のApproval候補）、`AWOP-07-04`（Human Gateへの振り分け） | AC-09、AC-12、`AWOP-12-02`、`AWOP-12-03` | 未確認またはPROPOSEDのMap関係、Approval候補の理由、SupervisorまたはHuman Gateへの送付結果 |
| C-02 | 初期Release外 / P0実装対象外 | Dashboardの進捗率 | Task状態、内部工程、完了済み工程を表示する | `AWOP-09-03`（Task状態・内部工程・待機理由の表示。進捗率は対象外）、`AWOP-09-11`（主要状態のUI表示） | AC-07、AC-08、AC-14、AC-18、`AWOP-12-03` | Task状態、内部工程、完了済み工程の表示Test結果。進捗率の算出値や率表示は記録しない |
| C-03 | 初期Release外 / P0実装対象外 | Project AdminによるTask Assigneeの強制引き継ぎ | 自動移行せず、元のTask AssigneeとRunnerの復帰を待つ | `AWOP-06-08`（Assigneeの明示再開と新Execution。別Runner引き継ぎは対象外）、`AWOP-05-09`（同じRunnerの再接続・照合・再開）、`AWOP-06-07`（実行中Taskの別Runner自動移行を対象外） | AC-07、AC-08、`AWOP-12-05` | Offline時のTask固定、Claim・Runner維持、同じRunnerの再接続、新Execution作成の障害試験結果 |
| C-04 | 初期Release外 / P0実装対象外 | Task AssigneeがいないTaskを再ReviewするRunnerの自動選択 | Task作成元または最後にReviewしたRunnerが再接続するまでWAITINGにする | `AWOP-07-06`（Review実行先の固定、Offline時のWAITINGと再開）、`AWOP-07-08`（WAITING BlockerとRunner再接続の回復手順） | AC-08、AC-15、AC-19、`AWOP-12-04`、`AWOP-12-05` | Task作成元または最後のReview Runnerが不在の間のWAITING理由、再接続後のReview再開、別Runnerへ移さない結果 |
| C-05 | 初期Release外 / P0実装対象外 | GitHub CI結果の取得範囲とDashboard表示 | Commit、Push、PRとAuditだけを記録する | `AWOP-04-10`（Commit・Push・Draft PRとAuditの記録。CI結果取得は対象外）、`AWOP-09-03`（DashboardのP0状態表示）、`AWOP-09-10`（Audit Eventの追跡） | AC-13、AC-14、`AWOP-12-06` | Commit・Push・PR・Auditの記録と追跡、CI結果を取得またはDashboard表示しないことのTest結果 |
| C-06 | 初期Release外 / P0実装対象外 | macOS Runnerの自動Update | 新しい版を手動で再配布する | `AWOP-05-10`（手動再配布と実macOS試験。Runner自動Updateは対象外）、`AWOP-05-04`（Runner自動Updateを対象外） | AC-08、20.1、`AWOP-05-10`、`AWOP-12-05` | 手動再配布、再起動、切断・再接続の実macOS試験結果。自動Updateの実装・設定・Flagは作成しない |
| C-07 | 初期Release外 / P0実装対象外 | Task間競合の判断権限をMemberへ委任する機能 | Project Adminが複数Taskの優先順位を判断する | `AWOP-07-07`（Human Gateとしての仕様・優先順位判断と認可）、`AWOP-07-04`（Project優先順位をHuman Gateへ送る振り分け）、`AWOP-07-05`（FIFOとHuman Gate解決後の再判定） | AC-04、AC-15、AC-22、`AWOP-12-03`、`AWOP-12-04` | Project Adminによる優先順位判断、Memberによる代行不可、判断後の競合・FIFO再確認のTest結果 |
| C-08 | 初期Release外 / P0実装対象外 | Project AdminによるHuman Gateの担当者変更 | 指定された承認者の対応または再エスカレーションを待つ | `AWOP-07-07`（同じHuman Gateの承認者履歴と再エスカレーション。強制担当者変更は対象外）、`AWOP-07-08`（承認者不在BlockerとProject AdminへのCancel選択肢） | AC-11、AC-22、`AWOP-12-03` | 指定承認者への再提出、同じGateの履歴、承認者不在Blocker、再エスカレーションまたはCancelのEvidence |

## P0実装との境界

- 本表は対応表だけを追加し、C項目の実装、P1機能、将来用Interface、Feature Flag、C項目専用の本番代替実装を追加しない。
- P0では、確定できないMap関係を既存のSupervisorまたはHuman Gateへ送り、Task状態・内部工程・完了済み工程を表示する。Mapの確度閾値やDashboard進捗率の算出規則は確定しない。
- P0では、TaskとReviewのRunnerを自動で差し替えず、元の担当者・Runnerの復帰または指定承認者の対応を待つ。待機中はWAITINGと理由を保持し、再接続後に既存の再開・再判定経路を使う。
- P0では、GitHub CIの結果取得や自動Updateを行わず、Commit・Push・PR・Auditの記録と手動再配布だけを扱う。
- P0では、複数Taskの優先順位をProject Adminが判断し、Human Gateの担当者を強制変更しない。判断不能または承認者不在は、既存の再エスカレーション、Blocker、Cancelの経路で待機する。

この境界により、C項目の決定がなくても、対応するP0の受け入れシナリオを安全側の待機・表示・記録として検証できる。C項目を理由にP0のACを縮小したり、別の暫定APIを増やしたりしない。

## ID件数・Ticket参照の再確認

次の確認では、対応表のC行がC-01〜C-08を各1件持つことと、表から参照するTicket IDごとにRepository内のTicketファイルが存在することを確認する。Ticketが複数の領域に重複していないことも、検出結果のPathで確認する。

```sh
C_MAPPING=implementation-tasks/13-decisions/C-DECISION-MAPPING.md
rg -o '^\| C-0[1-8] \|' "$C_MAPPING" | sort | uniq -c
rg -o 'AWOP-[0-9]{2}-[0-9]{2}' "$C_MAPPING" | sort -u | while read -r ticket; do
  find implementation-tasks -type f -path "*/tickets/${ticket}*.md" -print
done
```

期待する結果は、C IDが8行で各IDの出現数が1、各Ticket IDが少なくとも1つのRepository相対Pathへ対応することである。実装後のTest名やEvidence保存先は、`AWOP-12-03`のRegistryと`AWOP-12-08`のReportで確定するまで予定扱いとする。
