# AWOP-09-22-C5-D0: CLI受領後のcommand claim契約を照合する

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 親：AWOP-09-22-C5
- 所有Repository：awop-control-plane
- 依存：AWOP-09-22-C1、C2（受入済み）

## 目的

既存CLI Task受領後に本番commands/claimが503になる原因を特定し、正式契約のままWorkerへ渡せる状態にする。新しい製品機能は追加しない。

## Write Scope

- `src/control-server/runner-transport/task-transport.ts`（command claimの契約接続のみ）
- `src/control-server/task-assignment/claim-reservation/`（既存outbox producerの契約接続のみ）
- `tests/integration/awop-09-22-c1/`（同境界の専用DB回帰のみ）
- `tests/unit/awop-09-22-c1/`（同境界の必要な回帰のみ）

## 受け入れ条件

- [x] 本番受領producerが保存したcommandを正式Parserとclaim consumerが受け取れるか、専用Fixtureで再現する
- [x] 原因が製品側の不一致なら既存契約に沿う最小修正と否定系を確認し、Fixture側だけの問題なら製品Sourceを変更せず具体的根拠を返す
- [x] 他者差分とC5 Runner／09-24 PRのWorktreeを保持し、秘密値・Raw Logを記録しない

## Coordinator Handoff

標準Control Plane worktreeで09-22の既存差分を保持して作業する。別Workerは09-24の専用PR Worktreeを変更中であり、本TicketとWrite Scopeは別。GitHub操作・Branch切替・Commit・stashはしない。

C5 attempt19をCoordinator Hostで実行すると専用Fixture成立、Web Task読取／CLI読取／受領PASS、その後POST /api/runner/v1/commands/claimはHTTP503。messages未送信。Task受領のoutbox producer、正式payload parser、Prisma-backed taskTransport.claimの呼出を一括で照合する。型検査成功だけで受入にしない。C5 Runner Harnessは読取のみ、そこにだけ問題があれば行・契約の有限根拠を返す。

承認済み専用loopback awop_test、合成Fixture、既存Host手順と必要なsandbox escalationを使う。dev DB reset・実GitHub Push・実Providerへの新しい入力送信は禁止。既存成功済み全体Testを繰り返さず、該当producer→claim consumerの実DBと必要な拒否を検証する。

### attempt01後のHost確認

同じC5 Host手順でTask読取・受領はPASS、command claimの503は解消し、messages送信まで到達した。ただし完了結果はHTTP409（`WORKER_RESULT_INGRESS_HTTP_409`）で拒否された。受領producerが保存したcommand identityと、claim adapterが返すoperation／execution／payload digest／version、result authorizationの照合を同じ接続範囲で確認する。認可を緩めず、正式契約に沿う最小修正を行う。Harness側だけの問題なら修正箇所と有限の根拠を返す。

Coordinatorの既存Host wrapperは `awop-0922-c5-host-gate.ts（CoordinatorのローカルHost wrapper）`。標準Runner worktreeをcwdとしてNode24で実行する。秘密値・Raw responseをReportへ転載しない。受領→claim→結果送信の接続と必要な拒否をまとめて検証し、Fixtureが不足するときは承認済み専用DB手順を再利用する。

## Coordinator受入

attempt04 completed Reportを回収。正式claim変換・結果受信の既存identity／Session／generation／repository／schema検証を保持し、STARTINGの許可をresultだけに限定した差分を照合した。型検査・Compile・対象Unit16件・Lint・diff check成功。CoordinatorのNode24 Host専用DB実行で両接続種別のTask読取・受領・Worker結果受信がPASS、HTTP409解消。接続種別Fixtureは実Provider接続成功ではない。残るWAITINGイベント・回答・再開・Finalizerは親C5で継続する。
