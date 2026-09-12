# AWOP-09-02-R1: PR #9 authoritative Result ingress修正

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/05-local-runner.md` 8.6、`requirements/09-interface-and-artifacts.md` 15.1
- 対応AC：AWOP-09-02のstale Execution／Session／復元世代拒否、C1の現在状態非適用、遅延Result Integration
- 関連親チケット：AWOP-09-02
- 依存：AWOP-09-02-C0、AWOP-09-02-C1

## 元PR Snapshot

- Repository：`awop-control-plane`
- Base：`b32fc9eff6fea139efd9586fff047f86758ab2e1`
- Source branch：`coordination/awop-09-02`
- Review対象Head：`8faad5a5a500f3e563f9893c7a69fa866d125ea5`
- Review：Control Plane PR #9、Review ID `5183979130`

## レビュー判定

| 指摘 | 分類 | 仕様根拠 | 対応 |
| --- | --- | --- | --- |
| stale Resultのcurrent identityがcaller入力であり受信時再認可にならない | 必須修正 | REQ-05-08 8.6、親Ticket／C1のstale Result AC | DB上のExecution、Session、復元世代、Task／Repository、Membership／Permissionをserver-ownedに再読込する |
| C0/C1 Integrationがrequired CIで実行されない | 必須修正 | 親Ticket、C0、C1のIntegration検証条件 | 専用PostgreSQL GateをCIへ追加し0 skipを検査する |

## 目的

Runner Resultを適用するたびにControl Serverのauthoritative current stateと最新権限を同一transaction／snapshotで再確認し、callerが古いidentityをcurrentとして偽装しても適用できないようにする。

## 対象

- [ ] Result ingress/application境界がcurrent Execution、Runner Session、Restore GenerationをDBから再取得する
- [ ] User／Project／Repository／Task／Execution対応とMembership／Permissionを受信時に再確認する
- [ ] current identityをResult payloadまたはcaller-supplied snapshotから選ばない
- [ ] authorizationとapplicabilityを同一transaction／snapshotで判定する
- [ ] session／execution切替、runner／membership／permission失効後のResultを監査可能な拒否結果にする
- [ ] AWOP-09-02 C0/C1の専用Database Integrationをrequired CIで非skip実行する

## 対象外

- Runner transport、Git通知Reconcile、C0 Schema／Migration、外部Queue
- 新しい認可方式やRole／Permission語彙
- 既存Migrationの変更

## 受け入れ条件

- [ ] Command発行後にDB上のExecutionが切り替わると、callerが旧identityを渡してもResultを適用しない
- [ ] Runner Session、Restore Generation、Membership／Permissionの失効を受信時再読込で拒否する
- [ ] Project／Repository／Task／Executionの不一致を拒否する
- [ ] 同一Operationの正当な保存済みResult replayと異内容Operation拒否を壊さない
- [ ] required CI Gateが対象Testを1件以上実行し、fail／cancel／skip／todoが0であることを検査する

## Write Scope

- `src/control-server/persistence/command-outbox/command-result-repository.ts`
- `src/control-server/persistence/command-outbox/command-replay-contract.ts`（caller-owned current identity除去の最小変更）
- `src/control-server/persistence/command-outbox/command-replay-repository.ts`（受信時認可接続に必要な最小変更）
- `src/control-server/persistence/command-outbox/command-result-authorization.ts`（既存境界へ閉じられない場合のみ新規）
- `src/control-server/persistence/command-outbox/index.ts`
- `tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts`
- `tests/integration/awop-09-02-C0-durable-command-outbox.test.ts`
- `tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts`
- `tests/integration/awop-09-02-R1-authoritative-result-ingress.test.ts`（必要なら新規）
- `.github/workflows/ci.yml`

既存のProject Context、Membership、Permission、Runner Session、Task／Execution readerを再利用する。追加Pathが不可欠な場合は実装を広げず`partial` Reportで返す。Schema／Migration、Runner、他PR branch、仕様RepositoryのTicket状態は変更しない。

## Validation

- 対象Unit Test
- 専用PostgreSQL Integration：Execution切替、Session／Generation／Membership／Permission失効、Project／Repository／Task不一致
- C0の再起動／同一Operation回帰
- 対象Typecheck／Lint／Build
- `git diff --check`
- Repository全体回帰は更新後のControl Plane PR #9 CIを正本とする
