# AWOP-08-03-C1: Analyzer Privacy境界とServer検証

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.2、13.3、13.12
- 対応AC：AC-09、AC-10、AC-15
- 親チケット：AWOP-08-03
- 依存：AWOP-08-03-C0、AWOP-05-05

## Write Scope

- `src/local-runner/analysis-draft-transport.ts`（新規）：既存Analyzer resultを送信allowlistへ変換し、既存Runner Transportの送信Portへ渡す境界だけを実装する
- `src/control-server/analysis/change-set-draft-ingress.ts`（新規）：受信Draftの形式、Project／Repository Scope、基準Map Version、allowlistを検証する境界だけを実装する
- `src/control-server/persistence/map-change-set-draft.ts`（新規）：既存Map Change Set SchemaとMap制約を再利用するDraft保存Port／Repositoryが必要な場合だけ追加する
- `tests/unit/awop-08-03-analyzer-privacy-server-validation.test.ts`
- `tests/integration/awop-08-03-analyzer-draft-ingress.test.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-03-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`src/control-server/analysis/change-set-draft.ts`、`src/control-server/analysis/generic-analyzer.ts`、`src/local-runner/transport-session.ts`、Map Schema／Migration、既存のProject／Repository／Runner認可実装は読み取り専用とする。`package.json`、新しいTicket固有`tsconfig`、既存TicketのSummary、Ticket状態は変更しない。

## 目的

Local Runnerから送信できる解析Metadataをallowlist化し、Server側でProject ScopeとMap Versionを検証してDraftを保存する。

## 対象

- [x] Local absolute PathをRepository相対Pathへ変換する
- [x] Source本文、完全Diff、Raw Logを自動送信しない契約を実装する
- [x] Server側で形式、権限、参照先、Map Versionを検査する
- [x] 別Project、別Repository、stale Map Versionを拒否する

## 対象外

- ユーザーが選択したCode Snippet共有
- Secret検査、隔離、伏字

## 受け入れ条件

- [x] Local absolute PathとSource本文をControl Serverへ送らない
- [x] cross-project／cross-repository／stale Draftを保存しない
- [x] 送信項目allowlist外の内容を拒否する

## 検証

- [x] 送信項目allowlistのUnit Test
- [x] RunnerからDraft保存までのIntegration Test
- [x] absolute Path、Source本文、stale Versionの否定Test

## Acceptance Evidence

- `tests/unit/awop-08-03-analyzer-privacy-server-validation.test.ts`: 5/5 passed
- `tests/integration/awop-08-03-analyzer-draft-ingress.test.ts`: 6/6 passed
- `npx tsc -p tsconfig.runner.json --noEmit --pretty false`: passed
- `npx tsc -p tsconfig.spikes.json --noEmit --pretty false`: passed
- `npm run typecheck:web`: passed
- `git diff --check`: passed
- Local absolute PathはRunner側でRepository相対Pathへ変換され、Source本文、完全Diff、Raw Log、Local rootはallowlist外として送信・保存境界で拒否されることを確認
- cross-project／cross-repository／stale Map Version／認可拒否は保存前に拒否されることを確認
