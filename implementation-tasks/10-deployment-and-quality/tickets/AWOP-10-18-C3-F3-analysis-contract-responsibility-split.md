# AWOP-10-18-C3-F3: Analyzer／Contract責務分割

- 状態：BACKLOG
- 優先度：P1
- 見積もり：2人日
- 親チケット：AWOP-10-18
- 対応要件：なし（Repository保守性改善）
- 依存：AWOP-10-18-C3

## 目的

C3監査で分割候補と判定したAnalyzer、Task Contract Repository、Change Set Draft ingressを、untrusted input、Git／Map解析、Scope／Evidence persistenceの責務に沿って最小限分割する。公開Contract、入力検証、認可、Digest、Persistenceの意味と挙動は変更しない。

## Write Scope

- `src/control-server/analysis/generic-analyzer.ts`
- `src/control-server/persistence/task-contract-repository.ts`
- `src/control-server/analysis/change-set-draft-ingress.ts`
- 上記3 Moduleから抽出する新規内部Module（各対象Moduleの所属Directoryに直接対応するFileのみ）
- `implementation-tasks/summaries/AWOP-10-18-C3-F3/`

## 対象

- [ ] AnalyzerのGit tree／diff collection、classification、analysis resultを責務ごとに分ける
- [ ] Task contractのmapping、Scope／Evidence validation、Persistenceを責務ごとに分ける
- [ ] Draft ingressのuntrusted payload parsing、認可／Map checks、Persistence ingressを責務ごとに分ける
- [ ] 外部入力は`unknown`から実行時検証を通し、既存のScope、Digest、Version、Evidence境界を維持する
- [ ] 既存CallerとTestを維持し、不要な互換Layer、依存Package、新規公開Contractを追加しない

## 対象外

- Task／Map／Draft公開Contract、Scope／Evidence／Digest、認証・認可、Schema、Migrationの変更
- 対象外のControl Server Module、Product Test、requirements、Ticket、Summaryの書換え
- Git Providerや外部Serviceへの接続方式変更、全体回帰Commandの子Ticket内での反復実行

## 受け入れ条件

- [ ] Analyzer／Contract／Draftの既存入力検証、認可、Scope確認、Digest、Persistence、Error contractを保持する
- [ ] 3つの対象Moduleの全既存Callerが解決し、不要な再Export・互換Layer・重複型定義がない
- [ ] 対応するAnalyzer／Draft／Task Contract Testの契約を維持し、Test変更は分割に必要な最小範囲に限る
- [ ] 対象外のSource、requirements、Ticket、Schema、Migration、依存Packageに変更がない
- [ ] Summaryに変更Module、入力信頼境界、Contract維持、局所Validation、未分割理由を記録する

## 検証

- [ ] `npm run typecheck:repository-remaining`
- [ ] `npm run typecheck:spikes`
- [ ] Analyzer／Draft／Task Contractの対応Unit・Integration Testの局所実行
- [ ] `git diff --check`

## 実装メモ

TypeScriptの型注釈だけでuntrusted payloadを受け入れない。分割後もvalidatorを実行時境界に残し、公開Contractを変更する必要が出た場合はScopeを拡張せずSummaryで返す。

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 所有者：Coordinator
- Base commit：`681faf7c5af780869a04f9ae303e297e685037b8`
- 起点Summary：`implementation-tasks/summaries/AWOP-10-18-C3/20260904T014052Z-worker-3.md`
