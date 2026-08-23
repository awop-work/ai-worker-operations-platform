# AWOP-10-15-P2: Repository保守Toolingと関連TestのTypeScript移行

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 親チケット：AWOP-10-15
- 対応範囲：Decision検査、Test DB reset、file-size検査と関連Test
- 依存：AWOP-10-14

## 目的

Repository保守に使うScriptと関連Testをstrict TypeScriptへ移行し、実DBやファイル走査の安全境界を変えずにBuild後の実行経路を成立させる。

## 対象

- `implementation-tasks/13-decisions/check-decision-mapping.ts`
- `implementation-tasks/13-decisions/check-open-decisions.ts`
- `implementation-tasks/13-decisions/decision-check-utils.ts`
- `scripts/database/reset-test-database.mjs`
- `scripts/quality/check-file-sizes.mjs`
- `tests/unit/decision-checkers.test.mjs`
- `tests/unit/file-size-check.test.mjs`
- `tests/unit/reset-test-database.test.mjs`
- `tests/integration/migration-recovery.test.mjs`
- `tests/integration/prisma-baseline.test.mjs`
- `tests/integration/prisma-table-definitions.test.mjs`
- `tests/integration/prisma-test-db-concurrency.test.mjs`
- 上記をBuildする専用`tsconfig`とSummary

## 対象外

- `package.json`の全体Script統合。これはP4で行う
- Prisma Schema、Migration、実DBの初期化、外部PostgreSQLへの接続
- Decisionの内容、Ticketの状態、`implementation-tasks/README.md`の更新

## 受け入れ条件

- [x] 対象ScriptとTestがstrict NodeNext TypeScriptでBuildできる
- [x] Build出力からDecision検査、file-size検査、Test DB resetの既存動作を実行できる
- [x] Test DB resetはlocal PostgreSQL、`awop_test`、開発DBとの分離、実DB未設定時の安全な拒否を維持する
- [x] file-size検査の除外Directory、WARN／FAIL境界、既存の巨大ファイル警告を維持する
- [x] Decision検査のHash／Revision／AC検証を維持し、既存子Ticketを親Ticketの重複として誤検出しない
- [x] 旧`.mjs`を残した二重実装、生成物のGit追跡、Scope外変更を作らない

## 検証

- [x] 専用`tsconfig`の`tsc --noEmit`またはBuild
- [x] 対象Unit／Integration Test
- [x] `check:decisions`相当のDecision検査とTest DB resetの否定系
- [x] 対象PathのESLint、`npm run check:file-size`相当、`git diff --check`

## 実装メモ

Build後のScriptが`dist`配下をRepository rootと誤認しないよう、root解決を確認する。子Ticketのファイル命名はDecision検査の親Ticket一意性検査と整合させる。

## Coordinator Review

Worker-2の実差分、Report、Summaryを確認し、P2を受入した。`tsconfig.repository-maintenance.json`のstrict NodeNext型検査とBuild、Unit 19件、Integration 4件と実DB未設定時の10件Skip、Decision mapping／open decision検査、Test DB resetの未設定拒否、対象ESLint、`git diff --check`をCoordinatorが再実行して成功した。親／子TicketのCanonical ID検査も137 Ticketで成功し、P2の変更Pathはwrite_scope内だった。file-size検査は未Commit作業ツリーでは削除前`.mjs`がGit indexに残るため一時的に読取Errorとなったが、現在のRename／削除を反映した一時Git indexで再実行し、既存`package-lock.json`のWARN 1件のみ、read-errors 0、FAIL 0を確認した。Dedicated PostgreSQLの実接続Evidenceは環境未設定のため未取得であり、後続のDB環境検証へ引き継ぐ。Package Scriptと文書の旧Path更新はP4のScopeとする。
