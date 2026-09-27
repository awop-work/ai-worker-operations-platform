# AWOP-09-20-C2: Runner PR #38とmainの競合を解消する

- 状態：BACKLOG
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/04-workflow.md`、`requirements/05-local-runner.md`
- 対応AC：AWOP-09-20、AWOP-09-19受入条件
- 親：AWOP-09-20
- 依存：AWOP-09-19（DONE）
- 所有Repository：`awop-runner`

## 目的

Runner PR #38の初期解析とFinalizerを、mainの新しいRunner構成とProtocol依存に接続し直す。

## Write Scope

- `package.json`、`package-lock.json`、`tsconfig.json`
- `src/`、`tests/`のPR #38とmainで競合する該当ファイル

## 対象

- [ ] mainで移動したSource境界へ初期解析、Finalizer、配送、呼出元を統合する
- [ ] Protocol依存とImport／Build設定を整合させる
- [ ] 受入済みの冪等性、Session、Journal、Git操作、配送Testを維持する

## 対象外

- 新要件 `9181b82` の実装、無関係なRunner機能、PRのMerge

## 受け入れ条件

- [ ] PR #38が現在のmainへ競合なく統合可能になる
- [ ] Typecheck、Build、対象Unit／Integration Testが成功する
- [ ] 初期解析とFinalizerがProduction入口から到達でき、重複・失敗・再送時の記録が後退しない

## 検証

- [ ] 初期解析・Finalizerの対象TestとProduction Composition確認
- [ ] PR #38のHead・mergeable・CI
