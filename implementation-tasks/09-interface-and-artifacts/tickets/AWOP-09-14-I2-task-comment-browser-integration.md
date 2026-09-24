# AWOP-09-14-I2: Task CommentのWeb・実DB統合検証

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親チケット：AWOP-09-14
- 依存：AWOP-09-14-C0／C1／C2、AWOP-09-14-I1
- 所有Repository：`awop-control-plane`

## Write Scope

- `tests/integration/awop-09-14-C1/`内の既存Fixtureの再利用・整理部分
- `tests/integration/awop-09-14-I2/`内の本Ticket専用TypeScript Harness／Test
- `tsconfig.control-plane-tests.json`の対象Test取込に必要な部分

## 目的

CoordinatorがWeb画面からsame-origin API経由でControl Planeの実DB保存を確認できる、専用Test DB限定のローカル検証経路を用意する。

## 対象

- [x] 専用`awop_test`にProject、VIEWERを含む参加者、Taskを用意し、C1の実Route／Repositoryへ届くローカルHTTP検証Endpointを提供する
- [x] Webの既存開発用`/api/*` Rewriteを通してTask Detail GETとComment GET／POSTが使えるようにし、操作後の再読込を実DBで確かめられるようにする
- [x] Fixtureと一時認証材料の後片付け、誤接続防止、秘密値・本文のLog非出力を扱う

## 対象外

- 製品API／Webの仕様変更、GitHub OAuth接続、開発・本番DB、既存認可・CSRFの迂回をProductionへ持ち込むこと

## 受け入れ条件

- [x] HarnessはLoopbackの専用`awop_test`以外で起動せず、Task Commentの実Route／Repositoryを呼び、POST後GETで永続Commentを取得できる
- [x] Coordinatorが既存Web画面の390px／Desktopで投稿・再読込・失敗復帰を操作できる。接続先、起動手順、終了・Cleanup手順が明確である
- [x] 既存C1の実DB／認可Test、Production Compositionの検証結果と併せ、VIEWERを含むProject Scope、CSRF、Task状態不変を確認できる
- [x] Harness停止後にFixtureと一時認証材料が残らず、秘密値やローカル絶対PathをCommit／Reportへ含めない

## 検証

- [x] 専用Test DBで非SkipのGET→POST→GET、失敗復帰、Cleanupを確認
- [x] 対象Typecheck・Lint・Test、`git diff --check`
- [x] CoordinatorがWeb実画面と実DB Routeの一続きの操作を確認

## Coordinator開始判断（2026-09-24）

C0／C1の実DB・認可境界、C2のWeb UI／Client、I1のControl Plane既定Buildは受入済み。Web開発Serverは`/api/*`をLoopbackのControl Plane側へRewriteする。既存C1 Integration TestはDBとRouteを直接検証するが、Web画面との一続きの操作は未確認。Production AuthのGitHub OAuthを使わず、検証専用のSession FixtureをTest Harness内だけで用いる。Workerは`none`でHarnessを実装し、専用DBでの非Skip実行とChrome操作はCoordinatorが担当する。既存Testの成功を無用に再実行しない。

## Coordinator受入確認（2026-09-25）

attempt-02の差分はC1 Fixture共通化とI2専用Harness／Testに限られ、公開Comment DTOに存在しない`projectId`期待値が除かれた。対象Typecheck・Lint・Compile・ArchitectureはWorkerで成功。Coordinatorが専用`awop_test`でC1／I2の4 Testを再実行し、pass 4・fail 0・skip 0を確認した。Chromeの既存Web画面からVIEWERで投稿し、再読込後の永続表示、次回POSTの503時の本文保持と再試行成功、Task状態不変をDesktop／390pxで確認した。390pxの横はみ出しはなかった。ChromeがHarnessのSession URLへの直接遷移を拒否したため、同じFixtureのテスト専用Cookieを一時設定して操作し、終了時に削除した。Harnessを直接起動してSIGINTで終了した後、Fixture Projectと一時Sessionがともに0件であることを確認した。初回のラッパー経由停止で残ったFixtureも既存Cleanup関数で除去した。
