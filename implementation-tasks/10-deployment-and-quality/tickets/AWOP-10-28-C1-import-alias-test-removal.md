# AWOP-10-28-C1: import alias専用TestとTest実行参照の削除

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 親チケット：AWOP-10-28
- 対応要件：なし（開発用Test衛生）
- 対応AC：なし（Repository衛生・CI整理）
- 依存：AWOP-10-16、AWOP-10-19
- Execution Repository：`awop-control-plane`

## 目的

`awop-control-plane`のimport alias書換え処理自体はRepository buildのために残し、その入力例・出力例・エラー例だけを検証する専用Unit Testを削除する。Testの削除に伴うコンパイル対象と直接実行参照だけを更新し、製品Testやimport alias実装へ変更を広げない。

## Write Scope

- `tests/unit/rewrite-import-aliases.test.ts`
- `tsconfig.import-alias-tool.json`
- `package.json`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-28-C1/`

`package-lock.json`は依存Versionを変更する必要が生じた場合だけ対象とし、依存Packageの追加・更新は行わない。

## 対象

- [x] `tests/unit/rewrite-import-aliases.test.ts`を削除する
- [x] `tsconfig.import-alias-tool.json`から削除Testのincludeだけを除去し、`scripts/quality/rewrite-import-aliases.ts`のbuildを残す
- [x] `package.json`のimport alias専用Test直接実行参照だけを除去し、`build:import-alias-tool`と`typecheck:import-alias-tool`を維持する
- [x] 削除Testの稼働中参照を確認し、Summaryに削除理由と残置した実装・buildの根拠を記録する

## 対象外

- `scripts/quality/rewrite-import-aliases.ts`、他のQuality script、Product Source
- `tests/unit`の状態機械、DB、Migration、Persistence、認証・認可、共有Contract Test
- `awop-protocol`、`awop-runner`、`awop-web`と中央仕様Repository
- API、Schema、Migration、依存Packageの機能変更、Test設定の全面再整理
- 生成済み`dist/`の手動削除、Commit／Push

## 受け入れ条件

- [x] import alias専用Unit Testが削除されている
- [x] `package.json`と`tsconfig.import-alias-tool.json`に削除Testの稼働中参照が残っていない
- [x] `scripts/quality/rewrite-import-aliases.ts`をNodeNext buildでコンパイル・実行できる
- [x] 削除対象外のProduct／Persistence／Security Testと実装に変更がない
- [x] C1のWrite Scope外に変更がなく、`git diff --check`が成功している

## 検証

- [x] `npm run build:import-alias-tool`
- [x] `npm run typecheck:import-alias-tool`
- [ ] `npm test`または既存Test入口で、削除された直接実行参照による失敗がないことを確認（Runtime worktreeの依存配置／protocol解決不備で全体Testは未完了。C1固有のbuild・typecheck・参照検索は成功）
- [x] 削除Path・Test名の稼働中参照検索
- [x] `git diff --check`

## Coordinator実行記録

- Group：AWOP-10-28
- Integration target：`main`
- Group Branch：`coordination/awop-implementation-maintainability-20260914`
- 所有者：Coordinator
- Worktree：Group Branchの`awop-control-plane` Runtime worktree

## Coordinator受入Evidence

- Worker-2のcompleted Reportを回収し、`package.json`、`tests/unit/rewrite-import-aliases.test.ts`、`tsconfig.import-alias-tool.json`だけの実差分を確認した。
- `npm run build:import-alias-tool`、`npm run typecheck:import-alias-tool`、Lint、削除Pathの稼働中参照検索、`git diff --check`は成功した。`scripts/quality/rewrite-import-aliases.ts`と既存のimport alias build入口は残っている。
- `npm test`は、Runtime worktreeでの`node_modules/jiti`未配置とprotocol packageの既存解決不備により、全体Testの完走を確認できなかった。これはC1の変更で発生した失敗ではなく、親Ticketの統合回帰確認で再確認する。
