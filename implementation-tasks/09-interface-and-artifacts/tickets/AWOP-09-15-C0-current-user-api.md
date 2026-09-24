# AWOP-09-15-C0: 現在の利用者を返すBrowser API

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：[02](../../../requirements/02-project-access.md) 4.2、[09](../../../requirements/09-interface-and-artifacts.md) 15.3
- 親チケット：AWOP-09-15
- 依存：AWOP-02-01のApplication Session・表示名規則
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/app/api/auth/me/`の新規GET Routeと専用Composition
- `src/auth/`の既存Session／表示名境界への最小限の接続
- `tests/unit/`の本Route専用Test
- `tests/integration/`の本Route専用Test

## 目的

認証済みBrowser Sessionに結び付く利用者の表示名を、共有Web Shellへ安全に返す。

## 対象

- [x] `GET /api/auth/me`で`{ displayName: string }`を返す。アプリ内表示名を優先し、空・未設定ならGitHubアカウント名を使う
- [x] 既存Application Sessionの認証・失効境界を再利用し、利用者をDBのSession主体から取得する
- [x] 応答と失敗を非Cacheにし、内部ID・Credential・Cookie・メールを返さない

## 対象外

- OAuth／Sessionの発行・更新、Logoutの変更、プロフィール更新、Project Roleの表示、Web Component

## 受け入れ条件

- [x] 有効Sessionでは正しい利用者の表示名を返し、アプリ内表示名未設定時のfallbackを確認できる
- [x] 未認証・失効・不正Sessionは利用者情報を返さない。DB障害と入力異常は安全な失敗応答になる
- [x] Responseには`displayName`以外の個人情報・Session情報を含めない
- [x] Production CompositionからRouteが利用でき、既存Auth／Project Routeを退行させない

## 検証

- [x] Route Unitと専用`awop_test`で非SkipのSession／User取得・失効・fallback Test
- [x] Typecheck・Lint・対象Test・Build・`git diff --check`

## Coordinator開始判断（2026-09-25）

AWOP-02-01のGitHub OAuth／Application Sessionと`resolveDisplayName`は受入済み。新Routeは既存認証境界の読み取りだけを使い、C1のWeb変更・既存Project／Comment RouteとWrite Scopeが重ならない。専用`awop_test`の非Skip検証はCoordinatorが受入前に実行し、Workerは`none`でRouteと対象Testを実装する。固定WorkerはIDLE、Control Planeの本Group Branchはcleanである。
