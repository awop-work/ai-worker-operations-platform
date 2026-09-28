# AWOP-09-19-C44: Control Plane追補の統合先適用

- 状態：DONE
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

- [x] 旧Group Branchの受入済み追補（`5c0fac5..8eaf95c`）を専用Branchへ適用し、`develop`へ向けたPRでPR #102の先行内容と追補を確認できるようにする
- [x] Repository Runner Binding認可と初期解析Commandの同一Binding識別、Finalizer v2のPR URL永続・Task投影を現行構成に接続する
- [x] Human Gate未割当、本人Runner、Project設定、Task概要など追補の認可・表示契約を保つ
- [x] 現行`main`のRepository分割・永続化・認可・他Ticket機能を壊さず、必要なTestとMigrationを適用する

## 対象外

- 要件の追加、Protocol契約の変更、Web／Runner実装、`main`への直接Commit・Merge
- Git Conflict Markerを機械的に除くことだけを完了とする作業

## 受け入れ条件

- [x] 旧Group Branchで受け入れた正・負の振る舞いが、現行構成から到達可能である
- [x] 権限越境、古いBinding／Version、重複配送、PR URL不一致を安全に拒否する
- [x] 対象Unit／Integrationと専用DB Gate、標準Architecture・Lint・Typecheck・Build・通常Testが成功する
- [x] `git diff --check`が成功し、PR差分でPR #102の先行内容・未統合の追補・必要なTest／Migrationを識別できる

## 検証

- [x] 対象Unit／Integration、専用`awop_test` DB Gate
- [x] `npm run check`と差分・Migrationの整合

## 実装メモ

Worker開始時の`main` SHAは`9f1a3156ee5920771f2bf21593c6e37d06d8793d`、PR統合先`develop`の確認済みSHAは`532983cef9d03add18291bb24748cf6b7aa5107a`。利用者がWorker開始後にPR統合先を`develop`へ変更した。旧Group Branchの受入済みHeadは`8eaf95c71e47727ba1037160243d14cb3e478105`。既存の隔離Cherry-pick作業は未解決であり、Workerの実行先ではない。Protocol `292ec01`のnpm読取取得と依存固定は利用者承認済み。変更が5人日を超えると判明した場合、Coordinatorへ境界を返す。

## Coordinator Review: attempt-01

Reportは`partial`として回収済み。Workerが残した6ファイルの未解決Gitインデックスは、実ファイルに競合マーカーがないことを確認してステージし、`git ls-files -u`を空にした。`git diff --check HEAD`は成功。製品コードの修正は行っていない。

専用`awop_test`で実行したDB検証は、C33-D0 Binding 3件、C33-D3 Migration 1件、C34 Human Gate投影1件が成功した。C11 Finalizer DB結合は3件中2件成功、最初の`DB-backed Finalizer composition reads saved C5 settings and routes manual operations through the shared Runner boundary`で、手動COMMITの初回POSTが期待200に対して400を返した。`tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts`の`firstResponse.status`（約934行）を起点に、入力契約とRoute／Compositionの接続を調べて修正し、同じ専用DBテストを再実行すること。部分成果とテスト失敗のためTicketは`IN_PROGRESS`を維持する。

## Coordinator Review: attempt-02

Reportは`partial`として回収済み。C11の旧操作入力をProduction Compositionの`execute`へ接続し、Browserの`expectedVersion`経路を維持した差分を確認した。Coordinatorが専用`awop_test`でC11 Finalizer DB結合を再実行し、3件すべて成功した。

同じRouteのC32 Browser契約DB結合を追加確認すると3件が失敗した。Fixtureの`tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts`に残る`version: 1`（約386・398行）がProtocol v2の`parseRunnerFinalizerCommand`へ渡され、`RUNNER_FINALIZER_PROTOCOL_INVALID`になる。また2件目では`users.github_numeric_id`の重複が出た。Protocol Versionを確定定数へ合わせ、Fixture IDを衝突しない発行方法にして専用DB Gateを通すこと。製品の認可やBrowser契約を緩めてTestだけ通さないこと。Ticketは`IN_PROGRESS`を維持する。

## Coordinator Review: attempt-03

Reportは`partial`として回収済み。Protocol v2 Fixtureと一意の`github_numeric_id`に修正され、C32の専用`awop_test` DB Gateでは最初の2件が成功した。3件目は単独再実行でも失敗する。PUSH再開のPOSTは200を返し、外部呼出し記録も`["PUSH"]`になるが、直後のGET投影が`PUSH: PENDING`のままで、Testが期待する`PUSH: SUCCEEDED`と異なる。`tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts`の`afterPushView.steps`（約803行）を起点に、Command／Checkpointの永続化と読取投影、同期・非同期の状態契約を調べること。期待値だけを変えず、実際の完了条件と表示契約を整合させ、C32専用DB Gate 3件を通す。Ticketは`IN_PROGRESS`を維持する。

## Coordinator Review: attempt-04

Reportは`partial`として回収済み。WorkerはC32の同期Remote FixtureがPUSH成功だけを返していた問題を修正し、同じTransactionにProtocol v2の`DELIVERED` Command／Resultを記録した。Coordinatorが専用`awop_test`でC32 Browser契約DB Gateを再実行し、読取・非担当者／古いSnapshotの拒否・PUSH再開と不正Checkpoint拒否の3件すべて成功した。先行SnapshotでC33-D0 Binding 3件、C33-D3 Migration 1件、C34 Human Gate投影1件、C11 Finalizer 3件も成功済み。Workerの標準Typecheck・Lint・Build・通常Test、差分検査は成功。最終差分・Scope・否定系を確認して`completed` Reportへまとめること。`develop`とのGit競合解消とPR引渡しはCoordinatorが別途行う。

## Coordinator Review: attempt-05

`completed` Reportを回収し、54ファイルの実差分、Write Scope、認可・古いBinding／Version・重複配送・PR URL照合の負の経路を確認した。追加された2 Testファイルの末尾空行を除いて`git diff --check`を通し、Worker差分を`748ecec`としてCommitした。最新`origin/develop`（`372812c`）とのGit競合10ファイルはCoordinatorが解消し、Merge Commit `a8a523f`を作成した。Stagingのloopback認証除外は`/`と`/api/health`のみに限定したまま保持した。

結合後の`npm run typecheck`、`npm run lint`（既存Warningのみ）、通常Test（1492件、1375成功・117 DB skip）、Web Build、専用`awop_test`のC11／C32／C33-D0／C33-D3／C34（計11件）は成功した。一方、`npm run check`は`check:no-classes:run`で`src/app/api/projects/[projectId]/settings/personal-runner-route-serialization.ts:84`の`PersonalRunnerSerializationError` class宣言を検出して失敗した。このGateを満たすよう同ファイルのError構築を既存の関数方式へ変更し、`npm run check`を再実行すること。PR差分・CIの確認も未了のためTicketは`IN_PROGRESS`を維持する。

## Coordinator Review: attempt-06

`completed` Reportを回収した。変更はPersonal Runnerの例外構築1ファイルのみで、`code`、`name`、`instanceof`契約を保持した関数方式への置換を実差分で確認した。Workerの結合Snapshotで`npm run check`が成功し、Architecture、ファイルサイズ（既存Warning 3件・Failure 0）、class禁止（0件）、Lint、Typecheck、通常Test（1492件中1375成功・117 DB skip）、Web Buildを通過した。Coordinatorが実行した専用DB Gate 11件の対象にはこの変更がない。`git diff --check`成功。修正Commitは`bcfd31a`。`develop`との差分は先行PR #102と追補を含む182ファイルで確認済み。GitHub PRとCIの確認後に最終受入する。

## Coordinator Acceptance

GitHub [Control Plane PR #106](https://github.com/awop-work/awop-control-plane/pull/106)は`develop`向けReady for review、Head `bcfd31a68cce0663d0764918ad9904e0827c0c5c`、競合なし。通常`check`とCritical database gatesが成功した。専用`awop_test`のC11／C32／C33-D0／C33-D3／C34の11件もローカルで成功し、PR差分の`git diff --check`が成功した。先行PR #102を含む差分と追補を確認し、C44をDONEとして受け入れた。
