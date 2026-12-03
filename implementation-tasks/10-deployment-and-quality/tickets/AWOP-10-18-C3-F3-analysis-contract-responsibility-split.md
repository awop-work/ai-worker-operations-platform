# AWOP-10-18-C3-F3: Analyzer／Contract責務分割

- 状態：DONE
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
- `src/control-server/analysis/change-set-draft-ingress-contract.ts`
- `src/control-server/analysis/change-set-draft-ingress-input.ts`
- `src/control-server/analysis/change-set-draft-ingress-policy.ts`
- `src/control-server/analysis/generic-analyzer-analysis.ts`
- `src/control-server/analysis/generic-analyzer-contract.ts`
- `src/control-server/analysis/generic-analyzer-git.ts`
- `src/control-server/analysis/generic-analyzer-input.ts`
- `src/control-server/persistence/task-contract-repository-input.ts`
- `src/control-server/persistence/task-contract-repository-mapping.ts`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-F3/`

## 対象

- [x] AnalyzerのGit tree／diff collection、classification、analysis resultを責務ごとに分ける
- [x] Task contractのmapping、Scope／Evidence validation、Persistenceを責務ごとに分ける
- [x] Draft ingressのuntrusted payload parsing、認可／Map checks、Persistence ingressを責務ごとに分ける
- [x] 外部入力は`unknown`から実行時検証を通し、既存のScope、Digest、Version、Evidence境界を維持する
- [x] 既存CallerとTestを維持し、不要な互換Layer、依存Package、新規公開Contractを追加しない

## 対象外

- Task／Map／Draft公開Contract、Scope／Evidence／Digest、認証・認可、Schema、Migrationの変更
- 対象外のControl Server Module、Product Test、requirements、Ticket、Summaryの書換え
- Git Providerや外部Serviceへの接続方式変更、全体回帰Commandの子Ticket内での反復実行

## 受け入れ条件

- [x] Analyzer／Contract／Draftの既存入力検証、認可、Scope確認、Digest、Persistence、Error contractを保持する
- [x] 3つの対象Moduleの全既存Callerが解決し、不要な再Export・互換Layer・重複型定義がない
- [x] 対応するAnalyzer／Draft／Task Contract Testの契約を維持し、Test変更は分割に必要な最小範囲に限る
- [x] 対象外のSource、requirements、Ticket、Schema、Migration、依存Packageに変更がない
- [x] Summaryに変更Module、入力信頼境界、Contract維持、局所Validation、未分割理由を記録する

## 検証

- [x] `npm run typecheck:repository-remaining`
- [x] `npm run typecheck:spikes`
- [x] Analyzer／Draft／Task Contractの対応Unit・Integration Testの局所実行
- [x] `git diff --check`

## Coordinator受入確認

- 実差分はWrite Scopeに列挙した3つの対象Facade、9つの内部Module、F3 Summary、およびWrite Scopeの明示化に限定されている。対象外のProduct Test、requirements、Schema、Migration、依存Package、他Moduleの差分はない。
- Analyzerは公開Contract／Facade、入力・Path検証、Git collection、classification／resultへ、Task Contract Repositoryは入力／Project Scope、Prisma／JSON mapping、Transaction persistenceへ、Draft ingressはpayload検証、認可／Map checks、Persistence ingressへ分離されている。
- 既存Facadeの公開型・定数・Error・Factory・Aliasを維持し、既存Callerからの解決を確認した。`unknown`入力の実行時検証、Project／Repository／Evidence Scope、Digest、Version、Map Version、Persistence error normalizationを分割後もFacade経路で確認できる。
- 入力Parser、Git adapter、Task ContractのTransaction orchestrationは、それぞれ共有する検証／エラー境界、Git collection／解析境界、Transaction順序を保つ凝集した責務として現状維持とした。行数だけを理由に追加の抽象化・分割は行わない。
- Worker Summary `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-F3/20260904T043828Z-worker-1.md` とReport `implementation-tasks/runtime/worker-host/worker-1/AWOP-10-18-C3-F3/attempt-01/coordination-report.json` を確認した。
- Worker実行結果：`npm run typecheck:repository-remaining`、`npm run typecheck:spikes`、`npm run build:repository-remaining:compiled`、`npm run build:spikes:compiled`、対象ESLint、`git diff --check` は成功。対象compiled Testは17件成功、6件Skip、0件失敗。
- Dedicated DBを必要とする6件のSkipは既存opt-in条件によるもので、Repository全体回帰・実Database検証・PR CIは統合Snapshot／PR CIへ委譲する。

## 実装メモ

TypeScriptの型注釈だけでuntrusted payloadを受け入れない。分割後もvalidatorを実行時境界に残し、公開Contractを変更する必要が出た場合はScopeを拡張せずSummaryで返す。

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 所有者：Coordinator
- Base commit：`681faf7c5af780869a04f9ae303e297e685037b8`
- 起点Summary：`implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3/20260904T014052Z-worker-3.md`
