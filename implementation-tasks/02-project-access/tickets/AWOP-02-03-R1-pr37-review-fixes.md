# AWOP-02-03-R1: PR #37レビュー指摘のTest実行経路修正

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（PRレビュー追補）
- 種別：PRレビュー追補
- 親チケット：AWOP-02-03
- 対象Ticket：AWOP-02-03-D1、AWOP-02-03-D2
- 依存：AWOP-02-03-D1、AWOP-02-03-D2、AWOP-10-16

## 目的

PR #37のレビュー指摘に対応し、D1／D2の追加Unit Testを最新`main`のimport規約に合わせ、通常のRepository Buildと`npm test`のCompiled Test discoveryへ接続する。

## Write Scope

- `tests/unit/project-authorization.test.ts`
- `tests/unit/role-permission-mutation.test.ts`
- `tsconfig.repository-remaining.json`
- `implementation-tasks/02-project-access/tickets/AWOP-02-03-R1-pr37-review-fixes.md`
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-03-R1/`

既存のD1／D2 Product実装、`package.json`、Compiled Test Runner、D3 API／DB Integration、Ticket状態以外の進捗記録は変更しない。PRブランチへの最新`main`取り込みはCoordinatorが実施済みであり、WorkerはBranch操作を行わない。

## 対象

- [x] D1／D2 Unit Testのcross-directory importをRepository aliasへ変更する
- [x] 2つのUnit Testを`tsconfig.repository-remaining.json`の恒久的なCompile対象へ追加する
- [x] 通常の`npm run build:repository-remaining`と`npm test`で追加Testが発見・実行されることを確認する

## 対象外

- D1／D2の認可・Mutation・Audit実装の挙動変更
- D3のAPI／DB Integration、専用DB、外部CI設定
- Force Push、PR Merge、既存Ticketの状態変更

## 受け入れ条件

- [x] 2つのUnit Testが`../../src/...`等の親ディレクトリ相対importを使わず、既存alias規約で依存Sourceを参照する
- [x] `tsconfig.repository-remaining.json`が2つのUnit Testを明示的にCompile対象とする
- [x] 通常Build後のCompiled Test discoveryでD1 7件とD2 13件を含む20件が実行される
- [x] 既存のTest Runner、D1／D2 Product実装、D3 Integrationの範囲を拡張しない

## 検証

- [x] `npm run build:repository-remaining`
- [x] `npm run typecheck:repository-remaining`
- [x] `npm test`
- [x] `npm run lint`
- [x] `git diff --check`

## Evidence

- GitHub PR #37 review `5058773561`
- `requirements/02-project-access.md`
- `implementation-tasks/02-project-access/tickets/AWOP-02-03-D1-project-authorization-read.md`
- `implementation-tasks/02-project-access/tickets/AWOP-02-03-D2-role-permission-mutation-audit.md`
- `implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-16-import-alias-standardization.md`
