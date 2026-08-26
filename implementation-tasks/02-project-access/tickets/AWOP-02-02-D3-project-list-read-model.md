# AWOP-02-02-D3: Project一覧Read Model

- 状態：TODO
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.1〜4.3
- 対応AC：AC-20、20.1共通安全確認
- 親チケット：AWOP-02-02
- 依存：AWOP-02-02-D2

## 目的

現在有効なMembershipだけを根拠に、Userが参加しているProject一覧をProject単位で安全に読むRead Modelを用意する。

## 対象

- [ ] Application SessionのUserと有効Membershipを結び付けて一覧を返す
- [ ] 退出済み、無効、別ProjectのMembershipを一覧へ混ぜない
- [ ] 一覧の表示項目を最小限にし、監査Payloadや秘密情報を返さない
- [ ] Client指定Project IDだけで他Projectの存在を推測できないようにする

## Write Scope

- `src/control-server/persistence/project-list-read-model.ts`
- `tests/unit/project-list-read-model.test.ts`
- `tests/integration/awop-02-02-project-list.test.ts`

D2の作成Transaction、Membershipの監査Append、Role／Capability認可、画面Componentは変更しない。

## 対象外

- Project作成、Membership変更、Invite、Role／Capability、画面表示

## 受け入れ条件

- [ ] 有効MembershipのProjectだけが一覧へ含まれる
- [ ] 退出後のProjectと未参加Projectは空の結果または認可済みの固定結果になる
- [ ] Userが複数Projectへ参加している場合も各Projectの境界が保持される

## 検証

- [ ] Unit Test
- [ ] DB Integration Test
- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `git diff --check`
