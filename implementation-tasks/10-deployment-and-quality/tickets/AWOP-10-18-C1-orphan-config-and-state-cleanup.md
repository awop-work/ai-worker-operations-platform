# AWOP-10-18-C1: 孤児設定と旧Coordination状態の整理

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 親チケット：AWOP-10-18
- 対応要件：なし（Build／Test経路のRepository衛生）
- 依存：AWOP-10-12、AWOP-10-15-P4

## 目的

現行のPackage、Script、CIから参照されない一回限りの`tsconfig`と旧Coordination状態を除き、必要なProduct Testを共通TypeScript targetへ移して、実行経路の欠落を作らない。

## Write Scope

- `.gitignore`
- `package.json`
- `tsconfig.repository-remaining.json`
- `tsconfig.awop-02-02.json`
- `tsconfig.awop-02-03.json`
- `tsconfig.awop-02-05.json`
- `tsconfig.awop-02-06.json`
- `tsconfig.awop-03-01-d1.json`
- `tsconfig.awop-09-01-c1.json`
- `tsconfig.awop-09-10-c1.json`
- `tsconfig.awop-09-10.json`
- `tsconfig.confirmation-code.json`
- `tsconfig.invite-lifecycle.json`
- `runtime/state.json`
- `state.json`
- `session.json`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C1/`

## 対象

- [x] 候補設定の現行Code／Script／CI／手順参照を再確認し、履歴Summaryだけの参照と区別する
- [x] 候補設定にだけ含まれていたProduct Source／Testを、既存の共通targetで必要な範囲だけCompile・Testできるようにする
- [x] 候補の一回限り設定10ファイルを削除し、AWOP-ID依存の専用Build／Typecheck／Test Scriptを共通経路へ整理する
- [x] 旧root `runtime/state.json`、`state.json`、`session.json`を削除し、現行Runtime Rootとの混同を再発させないIgnore境界を追加する

## 対象外

- `implementation-tasks/runtime`、Product Source、requirements、正式Ticket、既存Summaryの削除・書換え
- Product Testの削除、Testの要件対応の変更、Database Schema／Migration／依存Packageの変更
- `tsconfig.json`、`tsconfig.runner.json`、`tsconfig.import-alias-tool.json`、`tsconfig.repository-agents.json`、`tsconfig.repository-maintenance.json`、`tsconfig.repository-remaining.json`、`tsconfig.spikes.json`以外の新規target追加

## 受け入れ条件

- [x] 上記10個の一回限り`tsconfig`と3個の旧root状態artifactが、現行実行経路の参照を残さず整理されている
- [x] 削除前に候補設定がCompileしていたProduct Source／Testが、既存共通targetまたは明示された既存手順へ引き継がれ、`npm test`のCompiled Test探索から黙って抜けていない
- [x] AWOP-02-03専用Scriptを除去または共通能力名の経路へ統合しても、通常Testと明示的なDatabase opt-in境界が維持される
- [x] rootの旧状態artifactを再生成しないIgnore規則があり、`implementation-tasks/runtime`は保持される
- [x] Product Source、requirements、正式Ticket、既存Summary、Schema、Migration、依存Packageに変更がない

## 検証

- [x] 現行Code／Script／CI／手順から削除候補への参照検索（履歴Ticket／Summaryは除外して分類）
- [x] `npx tsc -p tsconfig.repository-remaining.json --noEmit --pretty false`
- [x] `npm run build:repository-remaining`
- [x] `npm run typecheck`と`npm test`（専用DB未設定時の安全なSkipを含む）
- [x] `git diff --check`

## 実装メモ

設定ファイルの削除を目的にTestを削除しない。共通targetへ移せないTestは、Product要件と実行経路を確認したうえでSummaryに未解決として残し、別Ticketへ返す。外部DBへの接続やRuntime履歴の破棄は行わない。

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 所有者：Coordinator
- Base commit：`681faf7c5af780869a04f9ae303e297e685037b8`
- Worktree：Group Branchの現行Repository worktree

## Coordinator受入Evidence

- Attempt 2のSummary：`implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C1/20260904T022156Z-worker-1.md`
- 10個の候補`tsconfig`、rootの`runtime/state.json`・`state.json`・`session.json`を削除し、`implementation-tasks/runtime`は保持した。
- 現行Code／Script／CI／手順の参照を確認し、AWOP-02-03専用Scriptを共通経路へ整理した。候補設定由来の現行Source／Testは共通targetへ引き継がれ、Compiled Test探索から脱落していない。
- `npx tsc -p tsconfig.repository-remaining.json --noEmit --pretty false`、`npm run build:repository-remaining`、`npm run typecheck`が成功。
- `npm test`は769件中636件成功、133件Skip、失敗0。専用DB未設定時の安全なSkipを確認した。
- Ignore境界、出力対象の保持、現行参照の監査、`git diff --check`が成功。Product Source、requirements、Schema、Migration、依存Package、既存Summaryの内容は変更していない。
