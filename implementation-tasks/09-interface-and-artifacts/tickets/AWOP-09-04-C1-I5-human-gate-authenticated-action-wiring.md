# AWOP-09-04-C1-I5: Human Gate Authenticated Action Wiring

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 種別：C1 Integration Follow-up
- 対応要件：`requirements/09-interface-and-artifacts.md` 14.1、15.1、15.2
- 対応AC：AC-11、AC-22
- 親チケット：AWOP-09-04-C1
- 関連親チケット：AWOP-09-04
- 依存：AWOP-09-04-C1-I4、AWOP-09-04-C1-I3、AWOP-09-04-C1 attempt-05
- 所有Repository：`awop-web`

## 目的

Control PlaneのSession由来Actor Contextと既存double-submit CSRF CookieをHuman Gate画面へ接続し、本番Routeで許可された操作だけを送信できるようにする。

## Write Scope

- `src/app/human-gates/HumanGates.tsx`（API取得済みActor Contextによる送信前制御だけ）
- `src/app/human-gates/human-gates-api.ts`（I4 Response DTOと既存`__awop_csrf` Cookieの厳格な読取だけ）
- `src/app/human-gates/human-gates-logic.ts`（Session由来Actor Contextを使う最小判定変更だけ）
- `src/app/projects/[projectId]/gates/page.tsx`（caller-supplied権限情報を渡さない本番Compositionの確認または最小接続だけ）
- `tests/human-gates/api.test.ts`
- `tests/human-gates/logic.test.ts`
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-04-C1-I5/`（Coordinator回収時に生成するSummaryだけ）

上記以外のStyle／画面構造、Control Plane、Human Gate Domain／認可／状態遷移、Session／CSRF発行方式、Browser共通Client、Package／Lockfile、Protocol、Runner、Ticket statusは変更しない。

## 対象

- [ ] I4のSession由来Actor Contextを一覧取得時に検証し、現在承認者との比較へ使用する
- [ ] 既存`__awop_csrf` double-submit CookieをBrowserで厳格に読み、POSTの`X-CSRF-Token`へ渡す
- [ ] 本番RouteでOPENかつServer提供choiceかつ現在承認者の場合だけ操作を有効にする

## 対象外

- caller prop、URL、local storageによるActor IDまたはCSRF tokenの注入
- Server側認可やCSRF検証の代替
- 新しいSession／CSRF API、Meta tag契約、Cookie属性変更
- Human Gate画面の再設計

## 受け入れ条件

- [ ] 本番Routeで現在承認者は承認、差し戻し、再提出、再エスカレーションを既存APIへ送信できる
- [ ] 他者、未認証、非OPEN、Serverが返していないchoiceはPOST前に拒否される
- [ ] Actor ContextはI4 Responseだけを正本とし、caller inputを権限情報へ昇格しない
- [ ] CSRF Cookieの欠落、重複、不正形式はPOST前にFail-closedになり、Cookie全体やToken値をErrorへ含めない
- [ ] Server側Session、Project認可、Human Gate認可、CSRF検証を引き続き最終境界とする

## 検証

- [ ] Role別UI／Logic Test：現在承認者、他者、未認証、非OPEN、未提供choice
- [ ] Adapter Test：I4 Actor Context、Project／Gate不整合、CSRF Cookie正常／欠落／重複／不正形式
- [ ] `npm run test`、`npm run typecheck`、`npm run lint`、`npx next build --webpack`、`git diff --check`

## 実装メモ

CSRF Cookieは既存Control Planeのdouble-submit契約を再利用する。Token値を永続化・表示せず、操作時にBrowserから同名Headerへ渡す。API ResponseのActor Contextは表示・送信前制御にのみ使い、Server側の権限判定を省略しない。
