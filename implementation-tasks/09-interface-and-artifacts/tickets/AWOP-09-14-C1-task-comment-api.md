# AWOP-09-14-C1: Task CommentのProject認可付きBrowser API

- 状態：BACKLOG
- 優先度：P1
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親チケット：AWOP-09-14
- 依存：AWOP-09-14-C0、受入済みAWOP-09-01-C1のSession／Project Scope境界
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/app/api/projects/[projectId]/tasks/[taskId]/comments/`
- `src/control-server/task-comments/`内の本Ticket専用Application境界
- 本RouteのProduction Compositionに必要な既存Module
- `tests/unit/`、`tests/integration/`内のTask Comment API専用Test

## 目的

Task Commentの時系列取得と投稿を、既存Session・Project認可・CSRFに従うsame-origin APIとして提供する。

## 対象

- [ ] `GET/POST /api/projects/[projectId]/tasks/[taskId]/comments`で必要最小限のDTOを提供する
- [ ] Project参加者でTask閲覧可能な全Role（VIEWERを含む）に投稿を許し、認証・Project／Task ScopeをServerで再判定する
- [ ] POSTのOrigin／CSRF、本文Schema・長さ、Server所有ID・投稿者・日時を検証する
- [ ] UIが区別できる安全な認可・入力・保存失敗を返す

## 対象外

- Browser UI、他サービスへの送信、Task変更、Comment編集・削除、Role別の投稿制限追加

## 受け入れ条件

- [ ] 認可済みVIEWER／MEMBER／PROJECT_ADMINが自ProjectのTask Commentを取得・投稿できる
- [ ] 未認証、非参加者、別Project、別Task、存在しないTaskのGET／POSTはDataを漏らさず拒否される
- [ ] CSRF・Origin不正、空白・制限超過・不正JSONは保存前に拒否される
- [ ] POST成功後のGETで同じCommentを取得でき、Task状態・Version等を変更しない

## 検証

- [ ] Route Unit／Integration TestでRole、Project越境、Task不存在、CSRF、入力否定系を確認
- [ ] Freshな専用Test DBでGET→POST→GET、永続化と非Skipの認可境界を確認
- [ ] 対象Typecheck・Lint・Test・Build・`git diff --check`

## 実装メモ

既存Task Detail GETと同じProject Context／Task閲覧境界を再利用する。POSTをClientの表示状態やTask担当者判定だけで許可しない。Comment本文をRaw LogやError本文へ含めない。
