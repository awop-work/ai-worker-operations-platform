# AWOP-10-18-C3-R2: Draft入力Parserの責務分割

- 状態：DONE
- 優先度：P2
- 見積もり：1.5人日
- 親チケット：AWOP-10-18
- 関連Ticket：AWOP-10-18-C3-R1、AWOP-10-18-C3-F3、AWOP-08-03-C0、AWOP-08-03-C1
- 対応要件：なし（Repository保守性改善）
- 依存：AWOP-10-18-C3-R1、AWOP-10-18-C3-F3

## 目的

`change-set-draft-ingress-input.ts`に同居しているMap Change Set Draft payload parserと、Analyzer resultのtransport message／scope parserを、未信頼入力のSecurity境界を保ったまま分離する。既存Facade、公開alias、入力拒否、Project／Repository／Task／Evidence scope、Digest／MapVersion契約は変更しない。

## Write Scope

- `src/control-server/analysis/change-set-draft-ingress-input.ts`
- `src/control-server/analysis/change-set-draft-payload-input.ts`
- `src/control-server/analysis/change-set-draft-message-input.ts`
- `tests/unit/awop-08-03-change-set-draft.test.ts`
- `tests/unit/awop-08-03-analyzer-privacy-server-validation.test.ts`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-R2/`

## 対象

- [x] Draft payloadのnode／edge／evidence／unsupported／unconfirmed parserと、transport result message／scope parserを別責務Moduleへ分ける
- [x] 既存の`parseMapChangeSetDraftPayload`、`validateMapChangeSetDraftPayload`、`normalizeMapChangeSetDraftPayload`、`normalizeChangeSetDraftIngressInput`、`validateChangeSetDraftIngressInput`、`parseChangeSetDraftIngressInput`の公開入口と型を維持する
- [x] `unknown`入力のallowlist、型・長さ・path・scope・Digest・MapVersion・privacy制約、拒否時のError契約を変更しない
- [x] 既存Caller、Facade、Testの実行経路を維持し、抽出した内部Moduleを直接の新規公開APIにしない
- [x] 重複parser、単なるimport-only入口、不要な再Export、将来用の抽象化を追加しない

## 対象外

- Product挙動、Draft／Analyzer公開Contract、Security境界、Schema、Migration、外部接続の変更
- `src/control-server/analysis/`の対象外Module、Route、Repository、requirements、正式Ticket、既存Summaryの変更
- Test assertion、negative case、fixture意味、実行前提の変更
- `implementation-tasks/runtime`、Git履歴、依存Package、全体回帰Commandの反復

## 受け入れ条件

- [x] payload parserとmessage／scope parserが責務別の内部Moduleに分かれ、元のFacadeが公開入口として残っている
- [x] 既存の全公開aliasと既存Callerが解決し、重複定義・循環依存・不要な再Exportがない
- [x] allowlist、scope、digest、map version、privacy／fullDiff拒否、Error codeとfield契約が分割前後で維持される
- [x] 対象Testのcase、assertion、Test name、fixture境界が意味を変えずに維持される
- [x] Write Scope外のSource／Test／設定／Document／Migration／Package差分がない
- [x] Summaryに責務境界、公開入口維持、変更File、局所Validation、未分割理由を記録する

## 検証

- [x] `npm run typecheck:repository-remaining`
- [x] `npm run typecheck:spikes`
- [x] Draft／Analyzerの関連compiled Unit／Integration Test
- [x] 対象FileのESLint
- [x] `git diff --check`

## 実装メモ

行数を減らすこと自体を目的にせず、同一File内の異なる未信頼入力契約を分ける。既存aliasは互換目的ではなく現行Callerの公開入口維持に必要な範囲だけ残す。抽出中にContractやSecurity境界の変更が必要になった場合はScopeを拡張せず、Summaryで返す。

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 起点Ticket：`AWOP-10-18-C3-R1`
- 起点Evidence：`change-set-draft-ingress-input.ts`にpayload parserとmessage／scope parserが同居することを再監査で確認した。C3-R1の監査中は実装せず、本Ticketへ分離した。

## Coordinator受入確認

- Report `implementation-tasks/runtime/worker-host/worker-1/AWOP-10-18-C3-R2/attempt-01/coordination-report.json` とSummary `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-R2/20260904T062740Z-worker-1.md`を確認し、`_collect AWOP-10-18-C3-R2`を実行した。
- Reportの変更Pathは本TicketのSource 3件とSummaryだけであり、R3のD3 Source、Test、requirements、Schema、Migration、Package、runtimeへの変更はない。
- `change-set-draft-ingress-input.ts`を入力形式選択・scope照合のFacadeへ縮小し、payload parserを688行、message／scope parserを194行の責務別内部Moduleへ移した。既存Facadeの公開入口とaliasは維持し、内部相互利用に必要なExport以外の新規公開APIは追加していない。
- allowlist、unknown入力検証、path／Digest／MapVersion、Project／Repository／Task／Evidence scope、privacy／fullDiff拒否、Error code／field契約、既存CallerとTest discoveryを確認した。対象Testのassertion、name、fixture、意味は変更されていない。
- Worker Validation：`npm run typecheck:repository-remaining`、`npm run typecheck:spikes`、関連compiled Unit 10 pass、Analyzer ingress 6 pass・DB opt-in 4 skip、対象ESLint、`git diff --check`が成功した。DB skipとRepository-wide Full Checkは既存Gate／Integration Gateへ委譲する。
