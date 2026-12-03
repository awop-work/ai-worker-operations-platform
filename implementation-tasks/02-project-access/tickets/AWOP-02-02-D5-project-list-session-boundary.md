# AWOP-02-02-D5: Project一覧のApplication Session検証境界

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（Wave品質レビュー追補。D0〜D3の当初見積もりには追加計上しない）
- P0工数：対象外
- 種別：Wave品質レビュー追補（D3 Project一覧のSession検証境界）
- 対応要件：`requirements/02-project-access.md` 4.2、4.5
- 対応AC：AC-20、20.1共通安全確認
- 親チケット：AWOP-02-02
- 依存：AWOP-02-02-D3、AWOP-02-02-D4

## 起票理由

追補後のWave品質レビューで、Project一覧Read ModelがApplication Sessionの`status: ACTIVE`だけを確認し、idle期限、absolute期限、restore generationの検証を呼び出し側へ暗黙に委譲していることを確認した。候補Branchにはその呼び出し側と、期限切れ・世代不一致を拒否するTestが存在しないため、Read Modelの入口で認証済みSessionの有効性を保証する境界を正式に補う。

## 目的

Project一覧が、期限切れSession、復元世代が古いSession、または認証前のSession IDだけを根拠にProject情報を返さない状態にする。既存のApplication Session認証サービスとProject Scopeの責務を再利用し、D0〜D4のProject／Membership業務Contractを変更しない。

## 対象

- [x] Project一覧Read ModelのSession入力を、既存の認証済みApplication Session境界と矛盾しない形で検証する
- [x] idle期限切れ、absolute期限切れ、restore generation不一致、非ACTIVE Sessionを一覧取得前に拒否する
- [x] Session検証後もMembershipとProjectの同一Project境界、最小返却項目、Client指定Project ID非認可を維持する
- [x] 期限・世代の正常系と否定系をUnit／DB Integration Testで再現できるようにする

## Write Scope

- `src/control-server/persistence/project-list-read-model.ts`
- `tests/unit/project-list-read-model.test.ts`
- `tests/integration/awop-02-02-project-list.test.ts`
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-02/`

既存のApplication Session Store、API Route、Project／Membership Schema、Migration、D0〜D4正式Ticket、`EXECUTION_ORDER.md`、Requirements、ADRは変更しない。既存認証サービスとの接続が必要でも、APIや認証基盤へScopeを広げずCoordinatorへ返す。

## 対象外

- Application Sessionの発行、Cookie、OAuth、復元処理の変更
- Project作成、Membership変更、Role／Capability、Audit Writer、UI、API Routeの追加
- D0〜D4のAcceptance Criteria、見積もり、既存公開Contractの暗黙の拡張

## 受け入れ条件

- [x] Read Modelは、既存認証境界を通過していないSession IDだけではProject一覧を返さない
- [x] idle期限切れ、absolute期限切れ、restore generation不一致、REVOKED／非ACTIVE Sessionは空の固定結果または既存の安全な拒否結果になる
- [x] 有効期限内かつcurrent generationのSessionでは、従来どおり有効MembershipのProjectだけを最小項目で返す
- [x] 期限・世代検証はMembership検索より前に行われ、Client指定Project IDは認可根拠にならない
- [x] Error、Test、SummaryにSecret、Cookie値、Token、Sessionの機密値、URL、Payload、Raw Errorを出力・保存しない
- [x] D0〜D4の業務Source、Schema／Migration、公開Contractを変更していない

## 検証

- [x] Node.js 24系で対象Unit／Integration Testを実行
- [x] 期限切れ、世代不一致、非ACTIVE、正常Sessionの否定／正常Testを確認
- [x] `npm run build:awop-02-02`と専用Project一覧Test経路を実行
- [x] `npm run typecheck`
- [x] `npm run lint`
- [x] `npm test`
- [x] 専用`awop_test`が利用可能な場合だけDB Integration、Fixture Cleanupを確認
- [x] `git diff --check`

## Coordinator注記

このTaskは`w4-awop-02-02-wave-quality-review-post-hardening-20260827`のpartial Reportで確認されたSession validity boundaryだけを扱う。D4のTest helper整理、Transaction adapter typing、Audit Writer永続化は本Taskへ混ぜない。D5受入後に追補後Wave品質レビューとAWOP-02-02親Acceptance Gateを再実施する。

## Coordinator Review（2026-08-28）

`w4-awop-02-02-d5-project-list-session-boundary-20260827`、`w4-awop-02-02-d5-db-evidence-20260827`、`w4-awop-02-02-d5-db-summary-packaging-20260827`、`w4-awop-02-02-pr-readiness-final-gate-20260827`のReport、Summary、実際のmain差分を照合し、D5を受入れた。Read Modelは認証済みSession投影とDatabaseのSession行、current restore generation、idle／absolute expiryをMembership検索より前に検証し、Session ID単独、期限切れ、世代不一致、非ACTIVEをfail-closedにすることを確認した。

専用`awop_test`でD5の明示Opt-in Test 40件が全件成功し、skip／failure／cancelledはなく、Migration状態とFixture Cleanupも確認済みである。Node.js 24系のbuild、typecheck、lint、標準`npm test`、差分検査も成功し、PR #24はmainへマージ済みでCI 6項目が成功している。Secret、Cookie、Token、URL、Payload、Raw ErrorはEvidenceへ記録していない。
