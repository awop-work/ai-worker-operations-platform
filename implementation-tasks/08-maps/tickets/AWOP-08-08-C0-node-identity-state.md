# AWOP-08-08-C0: Node identityと状態lifecycle

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.10、13.11
- 対応AC：AC-09、AC-12
- 親チケット：AWOP-08-08
- 依存：AWOP-08-04、AWOP-08-07

## Write Scope

- `src/control-server/analysis/map-node-lifecycle.ts`（新規。既存MapNode／MapVersionNodeの固定Contractを再利用し、意味Identityの継続、PROPOSED／ACTIVE／RETIRED／MERGEDの遷移、MERGED先、Taskとの多対多参照を検査する副作用のないDomain境界だけ）
- `tests/unit/awop-08-08-c0-node-identity-state.test.ts`（Path／表示名変更時のIdentity継続、状態遷移、Remote統合前ACTIVE拒否、MERGED先・Project境界を確認する最小Unit Testだけ）
- `tests/integration/awop-08-08-c0-node-identity.test.ts`（既存専用`awop_test` FixtureでTask／Node参照と状態履歴の整合を確認する最小DB Integration Testだけ）
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-08-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のMap Schema／Migration、`map-constraints`、Map／Task Impact永続化、Baseline／Approval適用、Generic／Incremental Analyzer、Remote統合、API／UI、既存Test、`package.json`、共有tsconfig、Ticket status、README、EXECUTION_ORDER、mainは変更しない。C0は既存Schema／Constraintを再利用したIdentityと状態遷移の検査境界に限定し、rename／merge／splitの候補生成と否定系の詳細試験はC1へ渡す。Nodeの物理削除やAIによる自動確定を追加しない。

## 目的

変更されないNode IDと識別Key、PROPOSED／ACTIVE／RETIRED／MERGED状態を定義し過去参照を保持する。

## 対象

- [x] Node IDと識別Keyを定義する
- [x] PROPOSED→ACTIVE、RETIRED、MERGEDを実装する
- [x] MERGED先とTask多対多関係を保持する

## 受け入れ条件

- [x] Path／表示名変更だけで新IDを作らない
- [x] Remote統合前に新NodeをACTIVEにしない
- [x] RETIRED／MERGED履歴を保持する

## 検証

- [x] 状態遷移／参照DB Test

## Coordinator開始ゲート（2026-09-15）

- AWOP-08-04とAWOP-08-07は`DONE`で、既存のMapNode／MapVersionNode Contractと増分解析結果を利用できる。
- NodeのProject／Repository境界、内部ID、Map Node status語彙、Task Impact参照は既存Contract／Schemaを正とし、C0では新しいSchema／Migrationを作らない。
- C0はIdentity継続と基本状態遷移、既存Task／Node参照の整合だけを受入対象にする。rename／merge／splitの候補判断と循環・retired再利用などの詳細否定試験はC1で扱う。

## Coordinator retry note (2026-09-15)

- Attempt-01の専用`awop_test`実行は、既存の`map_versions_current_key`（同一Project／Repository／Map kindの`CURRENT`は1件）に対して履歴用Map Versionを複数件`CURRENT`で挿入したFixture違反で失敗した。C0実装の外部ブロッカーではないため、履歴Fixtureを既存Schemaで許容される状態値に修正して再検証する。

## Coordinator acceptance (2026-09-15)

- Attempt-05のcompleted Reportを確認し、`_collect AWOP-08-08-C0`を実行した。retry中にC0対象ファイルは変更されていない。
- Attempt-02のReportを確認し、`_collect AWOP-08-08-C0`を実行した。実装差分は`src/control-server/analysis/map-node-lifecycle.ts`、Unit Test、DB Integration Testの3ファイルに限定され、Schema／Migration／API／UI／既存Testは変更していない。
- Coordinator検証：Unit 5/5 pass、対象ESLint pass、専用`awop_test` DB Integration 1/1 pass、対象ファイルのdiff check pass。
- Identity継続、基本状態遷移、Remote統合証跡のない`PROPOSED`→`ACTIVE`拒否、`RETIRED`／`MERGED`履歴、Project-scoped TaskImpact多対多参照を確認した。
- Control Plane全体typecheckの既存Scope外TS2554は残るが、本Ticket対象ファイルのエラーではない。追加の全体回帰Testは実行・追加していない。

## Coordinator retry record (2026-09-15)

- Attempt-02／03はWorker環境から専用`awop_test`へ接続できず`partial`となったが、修正後の同じFixtureをCoordinator側で専用PostgreSQLへ接続し、対象DB Integration 1/1 passを確認済みである。
- Attempt-04は`local-test-db` Worker環境が利用不可としてCodex exec開始前に終了した。これは製品または前提条件のブロッカーではないため、`BLOCKED`へ変更せず`IN_PROGRESS`を維持する。
- 次のoutcome retryでは実装・Test差分を変更せず、CoordinatorのDB Evidenceと既存のUnit／Lint／型検査結果を引き継いで完了判定する。不要な全体回帰Testは追加しない。
