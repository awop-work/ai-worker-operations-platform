# AWOP-09-19-C2: 本人識別とTask概要の表示契約

- 状態：DONE
- 優先度：P1
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2
- 親：AWOP-09-19
- 依存：AWOP-09-18-C1、AWOP-09-15-C0
- 所有Repository：`awop-control-plane`

## 目的

概要の本人担当Task判定とTask詳細の概要表示に、Serverが持つ正確なデータを供給する。

## Write Scope

- `src/app/api/auth/me/`
- `src/control-server/persistence/project-dashboard-read-model.ts`
- `src/app/api/projects/dashboard-read/`
- `tests/unit/awop-09-15-C0-current-user-api.test.ts`
- `tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts`
- `tests/integration/awop-09-15-C0/current-user-api.test.ts`
- `tests/integration/awop-09-03-c0-i1-project-dashboard-read.test.ts`

## 対象

- [x] `/api/auth/me` に認証済みSessionの `userId` を加え、既存の表示名と認証失敗挙動を維持する
- [x] Project内Taskの詳細と一覧へ、Task個別に確定した概要を返せるContractを用意する。現行DBにTask個別の説明がなければ `null` とし、Plan全体の目的やタイトルの言い換えを概要へ流用しない。説明の永続化はC10で扱う
- [x] 概要とassignee IDの関係をProject境界・認可・既存の一覧契約を守って検証する

## 対象外

- 本人以外のTaskを一覧APIから除くこと。Project全体のTask画面は維持する
- Task Plan／Contractの変更、DB Migration、本人設定画面、Runner表示変更
- 概要のWeb描画（C3）

## 受け入れ条件

- [x] 認証済み本人IDが取得でき、未認証時には出ない
- [x] Task概要はTask個別の確定情報に限られ、Plan全体・Project外のデータを混ぜない
- [x] 概要がないTaskも正常に表示契約を返し、既存Clientとの互換性を保つ

## 検証

- [x] API／Repositoryの認可・Project境界・空値・複数Task Test、Typecheck、Lint、`git diff --check`
