# AWOP-09-19-C44: Control Plane追補の統合先適用

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：5人日
- 対応要件：[07](../../../requirements/07-conflict-and-gates.md)、[08](../../../requirements/08-maps.md) 13.7〜13.8、[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2
- 親：AWOP-09-19
- 依存：AWOP-09-19-C33-D0／D3、C39-D2／D6、C42（すべてDONE）、Protocol公開契約 `292ec01`
- 所有Repository：`awop-control-plane`

## 目的

PR #102後に受け入れたControl Planeの機能を、現在の統合先の構成を保ってレビュー可能な差分にする。

## Write Scope

- `src/app/api/auth/me/`、`src/app/api/projects/[projectId]/human-gates/`、`src/app/api/projects/[projectId]/settings/`、`src/app/api/projects/[projectId]/repository-runner-bindings/`、`src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/`、`src/app/api/projects/dashboard-read/`の追補に必要なFile
- `src/auth/server-bootstrap.ts`、`src/control-server/analysis/`、`src/control-server/gate/`、`src/control-server/persistence/`、`src/control-server/runner-transport/`、`src/control-server/workflow/finalizer/`の受入済み追補に対応するFile
- `prisma/`の追補Migration・Model、`package.json`、`package-lock.json`、関連する`tests/`、`tsconfig.control-plane-tests.json`、専用DB Gate設定

## 対象

- [ ] 旧Group Branchの受入済み追補（`5c0fac5..8eaf95c`）を現在の`main`を起点とする専用Branchへ適用し、既に統合済みの変更を重複させない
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
- [ ] `git diff --check`が成功し、PR差分に未統合の追補と必要なTest／Migrationだけが含まれる

## 検証

- [ ] 対象Unit／Integration、専用`awop_test` DB Gate
- [ ] `npm run check`と差分・Migrationの整合

## 実装メモ

統合先`main`の確認済み開始SHAは`9f1a3156ee5920771f2bf21593c6e37d06d8793d`。旧Group Branchの受入済みHeadは`8eaf95c71e47727ba1037160243d14cb3e478105`。既存の隔離Cherry-pick作業は未解決であり、Workerの実行先ではない。Protocol `292ec01`のnpm読取取得と依存固定は利用者承認済み。変更が5人日を超えると判明した場合、Coordinatorへ境界を返す。
