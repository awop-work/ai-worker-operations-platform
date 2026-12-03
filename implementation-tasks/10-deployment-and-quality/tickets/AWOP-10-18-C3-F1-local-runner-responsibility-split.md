# AWOP-10-18-C3-F1: Local Runner責務分割

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 親チケット：AWOP-10-18
- 対応要件：なし（Repository保守性改善）
- 依存：AWOP-10-18-C3

## 目的

C3監査で分割候補と判定したLocal Runnerの大規模Moduleを、責務、Data所有者、信頼境界に沿って最小限分割する。公開Export、Runner安全境界、状態遷移、外部入力の検証、実行時挙動は変更しない。

## Write Scope

- `src/local-runner/transport-session.ts`
- `src/local-runner/credential-lifecycle.ts`
- `src/local-runner/task-worktree-lifecycle.ts`
- `src/local-runner/operation-journal.ts`
- `src/local-runner/launch-agent.ts`
- `src/local-runner/egress-policy.ts`
- `src/local-runner/resource-limits.ts`
- `src/local-runner/analysis-draft-transport.ts`
- `src/local-runner/analysis-draft-input.ts`
- `src/local-runner/analysis-draft-message.ts`
- `src/local-runner/analysis-draft-parser.ts`
- `src/local-runner/credential-rotation.ts`
- `src/local-runner/credential-store.ts`
- `src/local-runner/credential-validation.ts`
- `src/local-runner/egress-address.ts`
- `src/local-runner/egress-connection.ts`
- `src/local-runner/launch-agent-plist.ts`
- `src/local-runner/operation-journal-contract.ts`
- `src/local-runner/operation-journal-storage.ts`
- `src/local-runner/resource-limit-gate.ts`
- `src/local-runner/resource-limit-policy.ts`
- `src/local-runner/resource-limit-probe.ts`
- `src/local-runner/task-worktree-git.ts`
- `src/local-runner/task-worktree-path.ts`
- `src/local-runner/transport-session-authority.ts`
- `src/local-runner/transport-session-protocol.ts`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-F1/`

## 対象

- [x] protocol parser／authority rotation／session stateを、責務が明確な内部Moduleへ分ける
- [x] credential validation／rotation／store lifecycleを、責務が明確な内部Moduleへ分ける
- [x] path／filesystem identity、Git probe、worktree lifecycleを、責務が明確な内部Moduleへ分ける
- [x] journal record／recovery classification／file I/O、plist serialization／LaunchAgent state／process control、egress policy、resource／process-group gate、draft transportを、各信頼境界を保ったまま分ける
- [x] 抽出後も既存Callerと既存Testが同じ公開入口で動き、不要な互換Layer、依存Package、将来用抽象化を追加しない

## 対象外

- 公開Export、Runner protocol、Credential／Keychain契約、Path／Git安全境界、Process制御、外部通信Policy、Schema、Migrationの変更
- `src/local-runner/`内の上記以外の既存Module、Product Test、requirements、Ticket、Summaryの書換え
- `implementation-tasks/runtime`、外部Service接続、全体回帰Commandの子Ticket内での反復実行

## 受け入れ条件

- [x] 各分割は既存の責務境界を明確にし、公開API、入力検証、状態遷移、エラーCode、Security挙動を保持する
- [x] 8つの対象Moduleの全既存Callerが解決し、不要な再Export・互換Layer・重複型定義がない
- [x] 対象範囲のLocal Runner Testが分割前と同じ契約を検証し、変更が必要な場合もTestの意味を変えない最小更新に限る
- [x] `src/local-runner/`の対象外File、requirements、Ticket、Schema、Migration、依存Packageに変更がない
- [x] Summaryに変更Module、責務境界、公開Export維持、局所Validation、未分割理由を記録する

## 検証

- [x] `npm run typecheck:runner`
- [x] `npm run typecheck:repository-remaining`
- [x] 影響するcompiled Local Runner Testの局所実行
- [x] `git diff --check`

## 実装メモ

行数を減らすこと自体を目的にせず、複数の入力解析、状態遷移、永続化、外部境界が同居している箇所だけを分割する。分割で公開Contractや信頼境界の変更が必要になった場合は、作業を拡張せずSummaryで返す。

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 所有者：Coordinator
- Base commit：`681faf7c5af780869a04f9ae303e297e685037b8`
- 起点Summary：`implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3/20260904T014052Z-worker-3.md`

## Coordinator受入Evidence

- Summary：`implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-F1/20260904T032923Z-worker-1.md`
- 8つの公開Facadeを維持し、Protocol／Authority、Credential、Worktree、Journal、LaunchAgent、Egress、Resource、Analysis Draftの内部責務を計18個の新規Moduleへ分離した。Worker Reportの変更Pathはすべて本TicketのWrite Scope内で、Test／requirements／Schema／Migration／依存Packageの変更はない。
- `npm run typecheck:runner`、`npm run typecheck:repository-remaining`、変更FileのESLint、`npm run build:runner:compiled`、`npm run build:repository-remaining:compiled`、`npm run build:spikes:compiled`が成功。
- compiled Local Runner Testは184件中181件成功、3件Skip、失敗0。8 Facadeのimport smoke testと`git diff --check`も成功した。
- `credential-lifecycle.ts`と`transport-session.ts`は、それぞれCredential／Sessionの状態遷移を保持するFacade本体であり、検証・rotation／authority・状態更新をさらに分離すると不変条件を跨ぐため、今回の責務分割では現状維持とした。行数だけを理由に追加分割していない。
