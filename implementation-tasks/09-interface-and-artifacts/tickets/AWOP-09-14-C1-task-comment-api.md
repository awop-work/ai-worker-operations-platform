# AWOP-09-14-C1: Task CommentのProject認可付きBrowser API

- 状態：DONE
- 優先度：P1
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親チケット：AWOP-09-14
- 依存：AWOP-09-14-C0、受入済みAWOP-09-01-C1のSession／Project Scope境界
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/app/api/projects/[projectId]/tasks/[taskId]/comments/`
- `src/control-server/task-comments/`内の本Ticket専用Application境界
- `src/auth/server-bootstrap.ts`内の本RouteのProduction Composition接続
- `tests/unit/`内のTask Comment API専用Test
- `tests/integration/`内のTask Comment API専用Test

## 目的

Task Commentの時系列取得と投稿を、既存Session・Project認可・CSRFに従うsame-origin APIとして提供する。

## 対象

- [x] `GET/POST /api/projects/[projectId]/tasks/[taskId]/comments`で必要最小限のDTOを提供する
- [x] Project参加者でTask閲覧可能な全Role（VIEWERを含む）に投稿を許し、認証・Project／Task ScopeをServerで再判定する
- [x] POSTのOrigin／CSRF、本文Schema・長さ、Server所有ID・投稿者・日時を検証する
- [x] UIが区別できる安全な認可・入力・保存失敗を返す

## 対象外

- Browser UI、他サービスへの送信、Task変更、Comment編集・削除、Role別の投稿制限追加

## 受け入れ条件

- [x] 認可済みVIEWER／MEMBER／PROJECT_ADMINが自ProjectのTask Commentを取得・投稿できる
- [x] 未認証、非参加者、別Project、別Task、存在しないTaskのGET／POSTはDataを漏らさず拒否される
- [x] CSRF・Origin不正、空白・制限超過・不正JSONは保存前に拒否される
- [x] POST成功後のGETで同じCommentを取得でき、Task状態・Version等を変更しない

## 検証

- [x] Route Unit／Integration TestでRole、Project越境、Task不存在、CSRF、入力否定系を確認
- [x] Freshな専用Test DBでGET→POST→GET、永続化と非Skipの認可境界を確認
- [x] 対象Typecheck・Lint・Test・BuildのCompile／Typecheck段階・`git diff --check`
- [ ] Repository全体BuildのPrerender完走（親の統合Gateへ委譲）

## 実装メモ

既存Task Detail GETと同じProject Context／Task閲覧境界を再利用する。POSTをClientの表示状態やTask担当者判定だけで許可しない。Comment本文をRaw LogやError本文へ含めない。

## Coordinator開始判断（2026-09-24）

C0の永続化・Migration・Fresh専用Test DBの非Skip検証を受け入れ、AWOP-09-01-C1のSession／Project Scope境界もDONEを確認した。既存Task Detail GETは認証・Project Context・Task閲覧を提供し、C1のRoute／Application専用ScopeはC0のSchema・Repositoryと分離する。固定Worker Hostの`local-test-db`接続元は未設定のため、Workerは`none`プロファイルでAPIと専用Testを実装し、Coordinatorが専用`awop_test`で必須の実DB／認可Integrationを受入前に非Skip実行する。未実行のDB Testを成功扱いしない。

## Coordinator受入確認（2026-09-24）

Workerのcompleted ReportとRoute／Application／Production Composition差分を回収した。Unit 5件、対象Typecheck／Lint、通常Test 1,215件、`git diff --check`を確認した。Coordinatorが専用`awop_test`をFresh resetしてMigration適用後にC1 Integration Testを実行し、GET→POST→GET、Project／Task境界、CSRF拒否、Task状態不変の2件成功・skip 0件を確認した。VIEWER／MEMBER／PROJECT_ADMINの投稿はRoute Unit Testと既存`PROJECT_VIEW`権限契約の組合せで確認した。Repository全体のNext.js `_global-error` Prerender失敗はC0時点から継続し、C1 RouteのCompile／Typecheckは成功しているため、全体Build完走は親の統合Gateへ保持する。
