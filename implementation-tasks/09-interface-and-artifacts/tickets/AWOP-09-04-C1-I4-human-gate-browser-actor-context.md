# AWOP-09-04-C1-I4: Human Gate Browser Actor Context

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 種別：C1 Integration Follow-up
- 対応要件：`requirements/09-interface-and-artifacts.md` 14.1、15.1、15.2
- 対応AC：AC-11、AC-22
- 親チケット：AWOP-09-04-C1
- 関連親チケット：AWOP-09-04
- 依存：AWOP-09-04-C1-I1、AWOP-09-04-C1-I2、AWOP-09-04-C1 attempt-05
- 所有Repository：`awop-control-plane`

## 目的

Human Gate一覧Responseへ認証済みSession由来のActor Contextを固定DTOとして追加し、Webがcaller inputを権限情報へ昇格せず送信前制御できるようにする。

## Write Scope

- `src/app/api/projects/[projectId]/human-gates/route.ts`（既存一覧ResponseへSession由来Actor Contextを追加する最小変更だけ）
- `tests/unit/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts`
- `tests/integration/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts`
- `tsconfig.control-plane-tests.json`（上記Integration Testの最小Include追加だけ）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-04-C1-I4/`（Coordinator回収時に生成するSummaryだけ）

上記以外のHuman Gate Domain／状態遷移／認可規則、Decision／Resubmission Repository、Schema／Migration、Session／CSRF方式、Web、Protocol、Runner、他Route、Ticket statusは変更しない。

## 対象

- [ ] Human Gate一覧Responseへ認証済みSessionのUser IDから導出したActor Contextを追加する
- [ ] Actor Contextと各Gateの`currentApproverId`をWebが比較できる固定DTOにする
- [ ] 既存のProject認可、一覧順序、Gate DTOを維持する

## 対象外

- Browser入力、query、headerによるActor ID指定
- Human Gate操作の認可規則変更
- CSRF tokenの発行方式またはCookie属性の変更
- Web UIの有効化

## 受け入れ条件

- [ ] Actor Contextは認証済みSessionだけから導出され、Browserが任意のActor IDを注入できない
- [ ] 未認証、Project越境、Session／Resource不整合はActor ContextやGate情報を返さずFail-closedになる
- [ ] 自分が現在承認者のGateと他者が承認者のGateを同じResponseから判別できる
- [ ] 既存Human Gate GET／POST、Project Scope、Server側認可、CSRF検証を変更しない

## 検証

- [ ] Unit Test：Session由来Actor Context、入力無視、既存Response保持
- [ ] 専用`awop_test` DB Integration：認証済み一覧、Project越境、別承認者、未認証をskipなしで確認する
- [ ] 対象Typecheck、対象Lint、`npm run db:validate`、`git diff --check`

## 実装メモ

既存の`authenticateHumanGateRequest()`が返すSessionを正本とする。Actor Contextは認可判断そのものをBrowserへ移さず、送信前制御に必要な最小識別子だけを返す。POSTは既存どおりSessionとServer側Human Gate認可を再評価する。
