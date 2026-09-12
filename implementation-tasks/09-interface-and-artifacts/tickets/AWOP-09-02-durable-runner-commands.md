# AWOP-09-02: Runner Commandの耐久送信と再送

- 状態：DONE
- 優先度：P0
- 見積もり：12人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.1
- 対応AC：AC-08、AC-13、AC-17、20.1
- 依存：AWOP-01-04、AWOP-05-06、AWOP-09-01

## 目的

Control Server再起動や通信切断があっても、同じ論理操作を一度だけRunnerへ適用できるようにする。

## 対象

- [x] Operation ID、Payload Digest、対象Execution、復元世代を送信前に保存する
- [x] 未通知Commandを再送し、Runnerの保存済みResultを再取得する
- [x] Git操作の通知喪失時は実状態照合へ切り替える

## 対象外

- Runner側Operation Journal
- Git操作そのものの実行

## 受け入れ条件

- [x] 同じIDと同じ内容の再送で副作用が増えない
- [x] 同じIDと異なる内容を拒否してAuditへ残す
- [x] 古いExecution、Session、復元世代のResultを適用しない

## 検証

- [x] Server再起動前後の再送Test
- [x] 重複、逆順、遅延ResultのIntegration Test
- [x] Git結果通知喪失のReconcile Test

## 実装メモ

送信の耐久化にはAWOP-01で決めたTransaction境界を使い、別のQueue基盤を追加しない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-02-C0](./AWOP-09-02-C0-durable-command-outbox.md) | 4 | AWOP-01-04、AWOP-05-06、AWOP-09-01 | DONE |
| [AWOP-09-02-C1](./AWOP-09-02-C1-result-replay-stale-guard.md) | 4 | C0、AWOP-05-06 | DONE |
| [AWOP-09-02-C2](./AWOP-09-02-C2-git-notification-reconcile.md) | 4 | C0、C1 | DONE |
| [AWOP-09-02-R1](./AWOP-09-02-R1-pr9-authoritative-result-ingress.md) | 4 | C0、C1 | DONE |
| [AWOP-09-02-R2](./AWOP-09-02-R2-pr12-runner-c2-ci-gate.md) | 1 | C2 | DONE |
| [AWOP-09-02-R3](./AWOP-09-02-R3-pr9-current-claim-execution.md) | 3 | C0、C1、R1 | DONE |
| [AWOP-09-02-R4](./AWOP-09-02-R4-pr9-terminal-execution-fallback.md) | 3 | C0、C1、R1、R3 | DONE |

原計画12人日、Review追補11人日の合計23人日。C0→C1→C2、R1／R2→R3→R4の順で進め、Git外部操作の通知喪失は一般Command再送と分離する。

## Coordinator Acceptance（2026-09-11）

C0、C1、C2の正式Ticketがすべて`DONE`であること、各Report／Summary／実差分、Ticket固有の受入条件とValidationを突合した。C0で送信前のOperation ID、Payload Digest、Execution、Session、復元世代を含むdurable Command Outboxと同一ID再送を実装し、C1で保存済みResultの再取得、同一内容のreplay、異なる内容・重複・逆順・古いExecution／Session／復元世代の拒否とAuditを実装した。C2でGit外部操作を一般Command再実行から分離し、実状態一致後だけ元Operation identityを保持した結果通知を現在Sessionから再送し、成功後だけRunner Journalの通知状態をdurable更新する経路を実装した。

各子Ticketの専用Unit／Database Integrationと差分検査に加え、Coordinatorが同一control-plane Group SnapshotでArchitecture、file-size、lint、全TypeScript検査、Test 670件（573成功、Database opt-in等97件skip）を確認し、登録済み環境を値を表示せず取得してNext.js production buildも成功させた。Runner Group Snapshotではtypecheck、全Unit Test 265件、実Transport Session境界を通すC2 Integration Test 1件、`git diff --check`が成功した。既存のfile-size警告1件、lint警告1件、Next.js Edge Runtime警告はerrorではなく、本Group差分の受入を妨げない。

## Coordinator Review再開（2026-09-12）

Control Plane PR #9 Review `5183979130`とRunner PR #12 Review `5183979890`を要件と実差分へ照合した。Control Planeはcaller-supplied current identityに依存しREQ-05-08 8.6の受信時再認可を満たさず、C0／C1 required CIも未接続であるためAWOP-09-02-R1を必須修正とする。Runner実装にはblocking defectを認めず、C2 Integrationをrequired CIへ接続するAWOP-09-02-R2だけを追加する。親は両R Ticketの受入と更新後PR CI確認まで`IN_PROGRESS`とする。

## Coordinator Review Acceptance（2026-09-12）

R1とR2の正式Ticket、Worker Report／Summary、Control Plane PR #9とRunner PR #12の更新後差分・CIを突合した。R1でResult受信ごとのauthoritative current state／最新権限再確認をSerializable transactionへ閉じ、caller-owned current identityを除去した。R2でRunner C2 Integrationをrequired CIへ接続した。Control Plane Head `37ebea125c80d3242d313c58b99572ec4c545924`のCI run `34675146760`とRunner Head `bf11aed`のCI run `34657591085`はいずれも成功し、各required Gateは対象Testを非skipで完走したため、Review修正と親Ticketを受け入れる。

## Coordinator Review再開（2026-09-12、Review `5185508409`）

Control Plane PR #9 Head `37ebea125c80d3242d313c58b99572ec4c545924`の再レビューを要件、Schema、実装へ照合した。Result認可がClaim内だけで一意な`attemptNumber`をTask全体で比較し、過去Claimの完了Executionをcurrentとして選べるため、REQ-03-05 5.1、REQ-05-08 8.6、親／C1のstale Result ACに反する必須修正と判定した。AWOP-09-02-R3で有効Claim／Executionからcurrent identityを選び直し、更新後PR CIを確認するまで親を`IN_PROGRESS`へ戻す。Runner PR #12には追加のblocking defectを認めず、R2の受入を維持する。

## Coordinator Review再受入（2026-09-12、Review `5185508409`）

R3のWorker Report／Summary、実差分、局所PostgreSQL Integrationと更新後PR CIを突合した。有効Claimを先に特定して同じClaimのactive Executionをcurrentとすることで、Claimをまたぐ`attemptNumber`比較を除去した。Control Plane Head `08db03b32ba475d5d3ccdd3b009ae3a310624a27`のCI run `34682357247`はAWOP-09-02 C0/C1必須Database Gateを含む全工程に成功したため、R3と親Ticketを再受入する。Runner PR #12の判定とR2受入に変更はない。

## Coordinator Review再開（2026-09-12、Review `5185984428`）

Control Plane PR #9 Head `08db03b32ba475d5d3ccdd3b009ae3a310624a27`の再レビューを要件、Execution Schema、R3実装へ照合した。現在Claimへの限定は適切だが、終端statusを検索前に除外するため、同一Claimの最新Executionが`FAILED`／`INVALIDATED`になると過去の`WAITING` Executionをcurrentとして再選択できる。REQ-03-05 5.1、REQ-05-08 8.4／8.6、親／C1のstale Result ACに反するため、AWOP-09-02-R4を必須修正とし、更新後PR CI確認まで親を`IN_PROGRESS`に戻す。

## Coordinator Review再受入（2026-09-12、Review `5185984428`）

R4のattempt-01〜02 Report／Summary、実差分、局所PostgreSQL Integrationと更新後PR CIを突合した。現在Claim内の最新Executionをstatusに関係なく先に確定し、最新が終端状態なら旧`WAITING` Executionへ戻さないことをUnit／実DBで確認した。最新`main`とのCI定義競合は各Ticketの必須Gateをすべて保持して解消した。Control Plane Head `21ed932f6aa5acb8fb2f3a2f5b7bf95baf991654`のCI run `34686889271`はAWOP-09-02 C0／C1必須Database Gateを含む全工程に成功し、PR #9は`MERGEABLE`であるため、R4と親Ticketを再受入する。Runner PR #12の判定とR2受入に変更はない。
