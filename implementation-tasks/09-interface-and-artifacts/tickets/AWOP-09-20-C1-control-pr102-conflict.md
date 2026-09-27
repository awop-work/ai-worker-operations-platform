# AWOP-09-20-C1: Control Plane PR #102とmainの競合を解消する

- 状態：BACKLOG
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/02-project-access.md`、`requirements/03-request-contract.md`、`requirements/04-workflow.md`
- 対応AC：AWOP-09-20、AWOP-09-19受入条件
- 親：AWOP-09-20
- 依存：AWOP-09-19（DONE）
- 所有Repository：`awop-control-plane`

## 目的

Control Plane PR #102の受入済み機能を、mainで進んだ構成整理・Task Transport・Protocol依存更新と両立させる。

## Write Scope

- `package.json`、`package-lock.json`
- `src/`、`tests/`のPR #102とmainで競合する該当ファイル
- 競合解消で必要になった既存Testの該当ファイル

## 対象

- [ ] 三者差分から競合箇所を確定し、Protocol Revision、Production Composition、認可、永続化、Test Fixtureを矛盾なく統合する
- [ ] AWOP-09-19のTaskコメント、依頼・招待、Map、初期解析、Finalizer配送を維持する
- [ ] main側のTask Transportと構成整理を維持する

## 対象外

- 新要件 `9181b82` の実装、無関係なRefactor、PRのMerge

## 受け入れ条件

- [ ] PR #102が現在のmainへ競合なく統合可能になる
- [ ] Production Build、Typecheck、関連Unit／Integration Test、影響を受けたDB Gateが成功する
- [ ] 認可、Project境界、重複配送、再起動時の結果が受入済み動作から後退しない

## 検証

- [ ] 競合箇所に対応するTestとDB Gate
- [ ] 標準check、PR #102のHead・mergeable・CI
