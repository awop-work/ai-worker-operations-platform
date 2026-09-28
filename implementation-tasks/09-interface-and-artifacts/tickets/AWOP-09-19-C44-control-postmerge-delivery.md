# AWOP-09-19-C44: Control Plane追補の統合先適用

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：5人日
- 対応要件：[07](../../../requirements/07-conflict-and-gates.md)、[08](../../../requirements/08-maps.md) 13.7〜13.8、[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2
- 親：AWOP-09-19
- 依存：AWOP-09-19-C33-D0／D3、C39-D2／D6、C42（すべてDONE）、Protocol公開契約 `292ec01`
- 所有Repository：`awop-control-plane`

## 目的

PR #102後に受け入れたControl Planeの機能を、現在の`develop`に向けたレビュー可能な差分にする。`develop`にはPR #102の内容が未反映のため、その先行内容も保持する。

## Write Scope

- `src/app/api/auth/me/`
- `src/app/api/projects/[projectId]/human-gates/`
- `src/app/api/projects/[projectId]/settings/`
- `src/app/api/projects/[projectId]/repository-runner-bindings/`
- `src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/`
- `src/app/api/projects/dashboard-read/`
- `src/auth/server-bootstrap.ts`
- `src/control-server/analysis/`
- `src/control-server/gate/`
- `src/control-server/persistence/`
- `src/control-server/runner-transport/`
- `src/control-server/runner/`
- `src/control-server/workflow/finalizer/`
- `prisma/`
- `package.json`
- `package-lock.json`
- `tests/`
- `tsconfig.control-plane-tests.json`
- `.github/actions/run-product-database-gates/action.yml`

## 対象

- [ ] 旧Group Branchの受入済み追補（`5c0fac5..8eaf95c`）を専用Branchへ適用し、`develop`へ向けたPRでPR #102の先行内容と追補を確認できるようにする
- [ ] Repository Runner Binding認可と初期解析Commandの同一Binding識別、Finalizer v2のPR URL永続・Task投影を現行構成に接続する
- [ ] Human Gate未割当、本人Runner、Project設定、Task概要など追補の認可・表示契約を保つ
- [ ] 現行`main`のRepository分割・永続化・認可・他Ticket機能を壊さず、必要なTestとMigrationを適用する

## 対象外

- 要件の追加、Protocol契約の変更、Web／Runner実装、`main`への直接Commit・Merge
- Git Conflict Markerを機械的に除くことだけを完了とする作業

## 受け入れ条件

- [ ] 旧Group Branchで受け入れた正・負の振る舞いが、現行構成から到達可能である
- [ ] 権限越境、古いBinding／Version、重複配送、PR URL不一致を安全に拒否する
- [ ] 対象Unit／Integrationと専用DB Gate、標準Architecture・Lint・Typecheck・Build・通常Testが成功する
- [ ] `git diff --check`が成功し、PR差分でPR #102の先行内容・未統合の追補・必要なTest／Migrationを識別できる

## 検証

- [ ] 対象Unit／Integration、専用`awop_test` DB Gate
- [ ] `npm run check`と差分・Migrationの整合

## 実装メモ

Worker開始時の`main` SHAは`9f1a3156ee5920771f2bf21593c6e37d06d8793d`、PR統合先`develop`の確認済みSHAは`532983cef9d03add18291bb24748cf6b7aa5107a`。利用者がWorker開始後にPR統合先を`develop`へ変更した。旧Group Branchの受入済みHeadは`8eaf95c71e47727ba1037160243d14cb3e478105`。既存の隔離Cherry-pick作業は未解決であり、Workerの実行先ではない。Protocol `292ec01`のnpm読取取得と依存固定は利用者承認済み。変更が5人日を超えると判明した場合、Coordinatorへ境界を返す。

## Coordinator Review: attempt-01

Reportは`partial`として回収済み。Workerが残した6ファイルの未解決Gitインデックスは、実ファイルに競合マーカーがないことを確認してステージし、`git ls-files -u`を空にした。`git diff --check HEAD`は成功。製品コードの修正は行っていない。

専用`awop_test`で実行したDB検証は、C33-D0 Binding 3件、C33-D3 Migration 1件、C34 Human Gate投影1件が成功した。C11 Finalizer DB結合は3件中2件成功、最初の`DB-backed Finalizer composition reads saved C5 settings and routes manual operations through the shared Runner boundary`で、手動COMMITの初回POSTが期待200に対して400を返した。`tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts`の`firstResponse.status`（約934行）を起点に、入力契約とRoute／Compositionの接続を調べて修正し、同じ専用DBテストを再実行すること。部分成果とテスト失敗のためTicketは`IN_PROGRESS`を維持する。
