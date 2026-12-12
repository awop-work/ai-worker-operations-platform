# AWOP-05-11-C6-R1: Next.js本番RouteのRuntime Owner共有

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-control-plane`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.6、8.7、[システム構成](../../../detailed-design/architecture/system-architecture.md) 節1、2
- 対応AC：AC-07、AC-08、AC-18、AC-21
- 依存：AWOP-05-11-C1、C3、C3-R1、C4。C6 attempt-05／06の実Route失敗を入力とし、C6の完了は依存しない
- Environment Profile：`none`。専用`awop_test`・実loopback TLSの最終確認はCoordinatorがC6で行う

## 目的

Next.js production buildで別々にbundleされたinstrumentationとRunner Routeが、同じControl Plane process-owned Runtime Ownerを参照できるようにし、登録RouteのHTTP 503を解消する。

## Write Scope

- `src/instrumentation.ts`
- `tests/unit/awop-05-11-c6-r1-owner-bridge.test.ts`（新規）
- `src/app/api/runner/v1/register/route.ts`（attempt-03後の追加Scope。別bundle由来の登録Error分類に限る）

C6が所有する`tests/integration/awop-05-11-c6-live-transport*.ts`、`tsconfig.control-plane-tests.json`、登録以外の既存Runner Route、Schema、Migration、Runner／Protocol Sourceは変更しない。追加Pathが不可欠なら、編集前に理由と最小Scopeを`partial` Reportで返す。

## 対象

- [x] production instrumentationで初期化したOwnerを、別bundleのRunner Routeからも同じprocess内で取得できるようにする
- [x] Ownerの単一生成、開始／停止、設定の不変性と未構成時のfail-closedを維持する
- [x] 別module instanceを模した否定・回帰Testを追加し、通常の単一module Testだけでは見逃す状態分離を検出する
- [x] 登録処理とRouteが別bundleで動く場合も、既知の登録拒否だけを既存のHTTP 401／409へ分類し、未知の失敗はHTTP 503を維持する

## 対象外

- Runner／Protocolのwire変更、Session／Command／Artifactの配送仕様変更
- process-local接続Registry、custom server、新Queue、process間でOwnerを共有する仕組み
- 本番Credential・本番DB・公開Originへの接続、C6の統合Fixture変更

## 受け入れ条件

- [x] Next.js production buildの実Routeで、無効Pairing Codeの登録Probeが未構成を示すHTTP 503ではなく既存の認証／validation拒否へ到達する
- [x] 正常な合成Pairing Codeでの登録が同じOwnerの認証済みRouteへ到達し、C6の実TLS／専用DB試験を先へ進められる
- [x] 二重Owner生成・二重停止・別Ownerへの差替えを許さず、未構成または不正設定ではTask開始前にfail closedする
- [x] Browser／Runner APIの公開Contract、DB Schema、秘密値の扱いを変更しない
- [x] 別bundle由来の登録Errorと未知のErrorを区別する対象Testが通り、無効Pairing Codeの実Route ProbeがHTTP 401・DB副作用なしとなる

## 検証

- [x] 別module instanceを模したUnit／否定系Test、対象Typecheck／Lint、production Build、`git diff --check`
- [x] CoordinatorがC6の専用`awop_test`・実loopback TLS・実Route Probeを実行し、HTTP statusとpass／fail／skipを安全な固定codeで記録する

## 起票根拠とREADY Gate（2026-09-24）

C6 attempt-05で無効Pairing Codeも実TCP／TLS経由のProduction RouteからHTTP 503となり、Pairingは`PENDING`、Runner／Credential／Sessionの増分は0だった。attempt-06ではFixtureの明示的なProduction bootstrap前提が揃っていることを確認した。本番bundleのinstrumentation entryはmodule ID `23322`、Runner登録Routeのimport先は別module ID `8431`に`configuredOwner`を持つ。Turbopackのmodule cacheはID単位なので、module-local変数を共有できない。C6のTest Scopeでは製品Sourceを直せない。

依存C1／C3／C3-R1／C4はDONE。C6と本TicketのWrite Scopeは非重複であり、同じControl Plane Worktreeの既存AWOP-05-11差分を保持して続行する。修正はControl Plane内部のOwner共有と登録RouteのError境界に限定し、仕様のRepository境界とHTTPS pull契約を変えない。利用者は仕様と矛盾しない局所修正を承認済み。C6受入前に本Ticketの修正と実Route回帰確認を完了する。

## Coordinator Review（2026-09-24）

attempt-01の`completed` ReportとWrite Scope内の差分を確認して`_collect`した。Workerの別module instance Unit、Typecheck、Lint、Test Build、Next.js production Buildは成功した。ただしCoordinatorが同じC6の専用`awop_test`・実loopback TLS・実Route Testを再実行すると、1件fail・skip0で、無効Pairing Code Probeは再び`C6_PRODUCTION_ROUTE_UNAVAILABLE`（HTTP 503）となった。元の障害を解消したEvidenceがないため受け入れず、Next本番起動でinstrumentationの初期化とRoute側Owner参照が同じ実行Contextか、別の起動失敗がないかを同じTicketで切り分ける。秘密値・Raw Log・ローカル絶対PathはEvidenceへ転記しない。

attempt-02では共有先を`process`へ移したが、Coordinatorの同じC6実Route Gateは1件fail・skip0で、無効Pairing CodeはHTTP 503、DB副作用なし、実TCP接続1・TLS成立1・TLS error 0だった。別module instance Unitは成功しても実Next起動Contextの証拠にはならない。2方式の共有先変更を重ねて試すのを止め、C6のTest専用ScopeでNext起動・instrumentation・Routeのどの境界が失敗しているか固定codeで診断するまで、製品修正の追加と本Ticket受入を保留する。

C6 attempt-10のCoordinator再確認で、診断preloadを外した実Next Routeはreadiness GETの期待値405を返し、無効Pairing Codeの登録POSTまで進んだがHTTP 503、専用DBの副作用なしだった。preloadありのGET 500は診断注入による別の失敗として切り離した。元のPOST 503は本Ticketの受入条件を満たさないため、同じProduction buildの実Routeで起動Owner・別bundle参照・Route依存取得の境界を調べる。`src/instrumentation.ts`と対象Unit TestのScopeで原因を直せない場合は、追加が必要な最小Pathと根拠を`partial` Reportで返す。C6 Fixtureや登録以外の既存Routeを本Ticketで変更しない。

attempt-03は追加の製品変更なしで`partial`回収した。Production buildではinstrumentationと登録Routeが別々のTurbopack runtimeを使うため、登録処理が投げた`RunnerRegistrationError`とRoute側の同名クラスの`instanceof`判定が一致しない可能性がある。登録Routeのcatchは判定が外れるとHTTP 503を返す。これは有力な仮説だが、HTTP 503だけではOwner依存取得失敗との区別がつかず、実原因とは確定していない。Coordinatorは本TicketのWrite Scopeに登録Routeを追加した。別bundle由来の固定登録Errorと未知Errorの否定系を先に確認し、既知Errorの分類に必要な最小修正だけを行う。実Routeの無効Pairing Code ProbeがHTTP 401に変わるかはCoordinatorが診断preloadなしのC6 Gateで確認する。変わらない場合は今回の仮説を成功Evidenceにせず、`partial`で原因を再分類する。

attempt-04は`partial`として回収した。Workerは登録Routeの`instanceof`依存を固定Error code判定に変え、別module instanceの401／409と未知Errorの503をUnitで確認した。対象Typecheck／LintとProduction buildも成功した。Coordinatorは同じ専用`awop_test`・実loopback TLS・C5配布Runnerで、C6の診断preloadを無効にした実Route Gateを実行した。無効Pairing Code ProbeはHTTP 401でDB副作用なし、有効Pairing Codeの登録POSTはHTTP 200まで進んだ。全体Testは1 fail／0 pass／0 skipで、次の停止点は`C6_REGISTER_KEYCHAIN_SAVE_FAILED`だった。これにより元の登録POST 503は解消したが、Ownerの認証済みRouteまで進む受入条件はまだ確認できない。R1は`IN_PROGRESS`に保ち、C6のKeychain境界の切り分け後に残る受入条件を確認する。

C6 attempt-36の同じProduction Route／実TLS／専用DB Gateでは、Runner登録、Keychain保存と登録State永続化を越え、認証済みSession、Task claim、Result受理まで進んだ。R1の元の登録POST 503とOwner未構成は再発していない。Workerは現在のR1差分と対象Unit／Typecheck／Lint／Production Buildの既存Evidenceを受入条件へ照合し、変更が不要なら追加実装や全体Gate再実行をせず`completed` Reportを返す。C6の実Task開始はOS境界Decision待ちであり、R1の登録Route修正とは切り離す。

attempt-05は追加変更なしの`completed`として回収した。実差分は許可した`src/instrumentation.ts`、登録Route、対象Unitの3 Pathで、process単位のOwner共有、二重構成・差替え拒否、既知登録Errorの401／409と未知Errorの503を確認した。attempt-04の局所Unit、Typecheck、Lint、Next.js production Buildと今回の差分checkは成功済み。同じ実Routeの無効Pairing CodeはHTTP 401・DB副作用なし、有効登録はHTTP 200となり、C6 attempt-36で認証済みSession・claim・Result Routeまで到達した。R1のACは満たしたため受け入れる。C6のOS境界Gateは別途保持する。
