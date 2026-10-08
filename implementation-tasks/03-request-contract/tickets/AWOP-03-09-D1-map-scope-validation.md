# AWOP-03-09-D1: 現行Map Contextと対象範囲の保存前検証

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：利用者追加指示、AWOP-03-09
- 対応AC：該当なし
- 依存：AWOP-03-09-D0

## 目的

現行Mapの安全な構成要素を渡し、受信時に最新Scopeで再検証して過剰な対象を拒否する。

## Write Scope

- `src/control-server/request/request-plan-control.ts`

- `src/control-server/persistence/task-contract-version/store.ts`
- `prisma/models/request-contract.prisma`
- `prisma/migrations/20261007010000_repository_scope_assessments/migration.sql`
- `tests/unit/awop-03-05-d0-contract-version-store.test.ts`
- `tsconfig.control-plane-tests.json`

- `src/control-server/request/request-intake-context.ts`
- `src/control-server/request/request-intake-result-ingress.ts`
- `src/control-server/request/request-intake-map-evidence.ts`
- `src/control-server/request/request-intake-repository-maps.ts`
- `tests/unit/request-intake-context.test.ts`
- `tests/unit/request-intake-result-ingress.test.ts`
- `tests/unit/request-intake-repository-maps.test.ts`
- `tests/integration/request-intake-conversation.test.ts`
- `tests/fixtures/request-intake-database.ts`
- `tests/fixtures/request-intake-runner-process.ts`

## 受け入れ条件

- [x] 許可済みProject／Repository・CURRENT・現Generationだけを読む。名前、Map ID、FILE／DIRECTORYのPath・名前・説明を上限付きで渡す。秘密情報を送らない。
- [x] Context 3を作り、受信時に同Transactionの最新Map Contextを再構築しProtocolのscope assessment検証を行う。
- [x] 余分なB・未確定・古いMap・越境・未許可・未回答を拒否し、無効提案ではContract Versionや承認待ちが残らない。
- [x] 旧Contextの互換性を維持し、専用awop_testで実際のResult ingressの正常・否定系・競合を確認する。

## 検証

該当Unit／Integration、対象型検査・Lint・diff check。DBをResetしない。
