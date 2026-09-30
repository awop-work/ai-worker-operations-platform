# AWOP-09-21-C12-D2: 本人RunnerのCLI利用可否をWeb APIへ返す

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/09-interface-and-artifacts.md` §15.4、`requirements/02-project-access.md` §2
- 対応AC：AWOP-09-21-C12の本人RunnerにおけるCLI状態表示
- 親：AWOP-09-21-C12
- 依存：AWOP-09-21-C12-D0、AWOP-09-21-C12-D1
- 所有Repository：`awop-control-plane`

## 目的

認証済みRunnerのCLI利用可否を現在Sessionに結び付けて受け、Browserの本人Runner情報へ安全な状態だけを返す。

## Write Scope

- `tests/unit/awop-09-21-c12-d2/`
- `tests/integration/awop-09-21-c12-d2/`

attempt 1までの製品差分（Transport、Persistence、本人Settings API、Schema／Migration）は保持する。現在のretryはDB Fixtureの補正のみを所有する。製品側の問題が判明した場合はSourceを変更する前にCoordinatorへ具体的に返す。

## 対象

- [ ] Runner認証、Owner、Session／Restore Generationを検査してD0 Reportを受信する
- [ ] 本人所有Runnerの最新状態だけを本人向けBrowser APIへ返し、切断・古い状態は利用可能と示さない
- [ ] Provider AccountやProject単位のProvider許可情報をCLI状態の根拠にしない

現在Sessionの表示用状態だけを扱う。新しいCLI履歴・監査・設定操作は追加せず、既存のRunner状態保持を使える場合はSchema追加もしない。

## 対象外

- Runnerのローカル検査、CLIのLogin情報保存、Web表示

## 受け入れ条件

- [ ] 本人の現行Runner／Session状態だけが返る
- [ ] 他人・他Project・古いSessionの情報を返さない
- [ ] 認証情報・Token・Raw CLI出力・ローカルPathを保存・返却しない

## 検証

- [ ] 専用`awop_test`で正常・越境・Session失効・切断・再送を確認する
- [ ] Typecheck、Lint、Build、`git diff --check`

## Coordinator Review（readiness）

D0／D1受入とControl PlaneのC13-D1・AWOP-09-22-C2-D1の共有Scope解放後にREADYを判定する。Project設定の旧Provider許可情報を流用しない。

## Coordinator Review（readiness更新・2026-09-30）

D0／D1、C13-D1、C2-D1はDONE。C5の実差分はConflict／Gate／Requestに限られ、Test Scopeも固有Pathへ絞ったため、本TicketのTransport／本人Settings APIと並行実装する。既存ProtocolのCLI利用可否Reportと本人RunnerのRead Modelへ接続し、新しい履歴や設定操作を追加しない。共有生成物を削除する全体Build／Test compileはC5と同時実行せず、必要時はReportでCoordinatorへ順序調整を求める。専用DB検証は既存の許可済み`awop_test`を使う。

## Coordinator Review（attempt 1）

partial Report回収。認証済みReportから現行Sessionに結び付ける保存と、本人Runner Read Modelの安全なCLI状態投影を確認。Coordinatorの専用`awop_test`一時Schemaで全Migrationを適用し、正常受信・本人取得・再送・越境拒否まで成功した。失効ケースは`expiresAt`を発行日時より前へ変更しており、`runner_device_credentials_state_check`に違反して停止した。DB接続や製品処理ではなくFixtureの日時不整合である。期限切れは有効な発行・期限の関係を保ち、Test clockを進めて再現する。切断・旧Session等の残るassertionまで通す。

retryのWrite Scopeを固有Testに限定し、C3-D1のTransport実装を並行して進める。追加のSchema・製品変更を推測で行わない。共有BuildはCoordinatorが最終Snapshotで順序調整し、成功済み全体検証を反復しない。認証済みCLI E2Eは親最終Gateへ残す。

## Coordinator Review（attempt 2）

completed Reportを回収したが、Coordinatorの専用DB実行は失敗。期限の発行日時との不整合は修正され、失効したCredentialのTransport拒否まで成功した。一方、本人Read Modelの失効表示assertion（386行）は実際の保存済みAVAILABLE／NOT_CONFIGUREDを返した。Fixtureは`fixture.clock`だけを期限後へ進めるが、`readPersonal`のRepositoryは`new Date()`で実時刻を評価するため、同じ失効条件を見ていない。テストの時刻を認証・Heartbeat・本人Read Model全体で整合させ、旧Session・更新・切断まで全assertionを一括確認する。DB制約を弱めたり、表示をUNKNOWNへ固定して通さない。Scopeは引き続き固有Testだけで、製品Sourceへの必要変更があれば先に具体的に報告する。IN_PROGRESSを維持する。

## Coordinator Review（attempt 3）

partial Report回収。Node Date mockで認証・本人Read Modelの時刻が整合し、Coordinatorの専用`awop_test`一時Schema・全Migration適用・Node 24／JITI Source実行は1 Test成功・失敗0・skip0。内部assertionの正常、本人限定、再送、越境、期限切れ、旧Session拒否、Credential更新、切断後UNKNOWNまで通過し、後片付けも成功した。Source／Schemaの追加変更はない。attempt 1のUnit／型検査／Lintとattempt 3のCompile成功を合わせ、局所AC確認済み。完了ReportへこのDB Evidenceを反映するだけで、成功済み検証の反復は不要。親の実接続E2Eと最終Buildは統合Snapshotで実施する。
