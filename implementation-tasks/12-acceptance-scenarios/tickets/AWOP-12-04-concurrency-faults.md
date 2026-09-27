# AWOP-12-04: 同時実行とstale障害注入

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[12](../../../requirements/12-acceptance-scenarios.md) AC-03、AC-07、AC-15、AC-17
- 対応AC：AC-03、AC-07、AC-15、AC-17
- 依存：AWOP-04、AWOP-06、AWOP-07
- Execution Repository：`awop-control-plane`
- Environment Profile：`none`。専用`awop_test`での最終DB GateはCoordinatorが実行する

## Write Scope

- `tests/integration/awop-12-04-concurrency-faults.test.ts`（新規。既存DB Harnessと実Repository経路を再利用）
- `tests/integration/awop-12-04/`（上記Testの合成Fixtureが必要な場合だけ新規）
- `tsconfig.control-plane-tests.json`（新Testのcompile登録が必要な場合だけ）

既存Domain Source、Schema、Migration、他TicketのTestは変更しない。実装欠陥が見つかった場合は期待値を緩めず、対象Repositoryと最小Scopeを`partial` Reportで示す。

## 目的

同時受領、競合判定、重複と逆順Event、古いVersionを実際の競争状態で検証する。

## 対象

- [x] 同一Taskと重なるTaskをBarrierで同時受領する
- [x] 重複、逆順、遅延Resultを注入する
- [x] 古いContract、Map、Execution、復元世代を送信する

## 対象外

- Domain Unit Testの再実装

## 受け入れ条件

- [x] 有効Claimと重なるReservationが一件だけ成立する
- [x] 古い入力から状態、Artifact、Git操作を更新できない
- [x] 同じ機械入力は同じ判定結果になる

## 検証

- [x] DB並行E2E
- [x] Event順序障害Test
- [x] 実行結果とAuditの確認

## 実装メモ

領域01と13のDB Test Harnessを再利用し、試験専用のLock機構は追加しない。

## READY Gate（2026-09-25）

領域04・06・07の対象親Ticketは`DONE`。AWOP-09-05／09-11も最新`main`で`DONE`となり、W25の先行UI Gateを満たす。既存のClaim／Reservation、Result replay、stale Workflow TestとDB Harnessが利用できる。新規Test専用Scopeは進行中のC6／R4のTransport Test・Sourceと重ならず、外部Service／Credentialを使わず開始できる。既存の局所成功を重複実行せず、Barrier競争とEvent順序の不足Caseを優先する。

## attempt-02 回収後の確認

実Command Result Repositoryの`readForReplay`はstale入力を拒否すると同時に、安全な拒否Auditを追記する。受け入れ条件の「状態、Artifact、Git操作を更新できない」は拒否Auditを禁止しない。追加TestはTask／Execution／Artifact／Resultの不変と、拒否Auditの追記・安全な理由Codeを区別して確認する。Git操作を持たないRepository経路ではGit操作不発を経路上で確認する。専用`awop_test`での実行とDB並行・Event順序の既存Evidence照合が終わるまで`IN_PROGRESS`とする。

attempt-03回収後、Coordinatorが専用`awop_test`で対象Testを実行した。stale Resultの本体Caseはpass、skip 0。`after` hookがExecutionより前にRunner Sessionを削除し、FK `23503`でTest Processはfailした。局所的な後片付け順序をattempt-04で修正し、同じ対象Testだけ再実行する。Test成功とは扱わない。

attempt-04回収後の同じDB Gateでも本体Caseはpass、skip 0だが、`after` hookはAudit append-only triggerの`55000`でfailした。根本原因はAuditを作るTestに行DELETE方式のAWOP-12-02 Fixture cleanupを使ったこと。attempt-05では既存AWOP-09-02-C1の独立Schema Harnessに合わせ、試験専用Schema内で実行し、Audit guardを維持したまま自分のSchemaだけを片付ける。専用DB Gate再成功まで`IN_PROGRESS`とする。

## 受入確認（2026-09-25）

attempt-05の対象差分は新規Integration Testと既存`tsconfig`への登録だけ。Workerの対象Typecheck／Build／ESLintが成功し、Coordinatorの専用`awop_test`ではstale Execution Resultと拒否AuditのTestが1 pass／0 fail／0 skip、独立Schemaの後片付けも成功した。既存AWOP-06-03-R5／R7の専用DB Barrierは同一Task・重複WRITE・Map鮮度を10/10以上で確認済み、AWOP-04-12-D0の専用DBは重複・逆順・Version・復元世代を4/4で確認済み。古いContract拒否はAWOP-03-05-D1、実Repositoryのstale ExecutionとTask／Execution／Artifact／Result不変、各拒否Auditは今回の新Testで確認した。Git Serviceを呼ばないResult Repository経路で外部Git操作は発生しない。成功済みの他Ticket全体Testは同じ境界を変更していないため再実行しない。
