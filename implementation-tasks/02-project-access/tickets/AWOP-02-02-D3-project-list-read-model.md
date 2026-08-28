# AWOP-02-02-D3: Project一覧Read Model

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.1〜4.3
- 対応AC：AC-20、20.1共通安全確認
- 親チケット：AWOP-02-02
- 依存：AWOP-02-02-D2

## 目的

現在有効なMembershipだけを根拠に、Userが参加しているProject一覧をProject単位で安全に読むRead Modelを用意する。

## 対象

- [x] Application SessionのUserと有効Membershipを結び付けて一覧を返す
- [x] 退出済み、無効、別ProjectのMembershipを一覧へ混ぜない
- [x] 一覧の表示項目を最小限にし、監査Payloadや秘密情報を返さない
- [x] Client指定Project IDだけで他Projectの存在を推測できないようにする

## Write Scope

- `src/control-server/persistence/project-list-read-model.ts`
- `tests/unit/project-list-read-model.test.ts`
- `tests/integration/awop-02-02-project-list.test.ts`

D2の作成Transaction、Membershipの監査Append、Role／Capability認可、画面Componentは変更しない。

## 対象外

- Project作成、Membership変更、Invite、Role／Capability、画面表示

## 受け入れ条件

- [x] 有効MembershipのProjectだけが一覧へ含まれる
- [x] 退出後のProjectと未参加Projectは空の結果または認可済みの固定結果になる
- [x] Userが複数Projectへ参加している場合も各Projectの境界が保持される

## 検証

- [x] Unit Test
- [x] DB Integration Test
- [x] `npm run typecheck`
- [x] `npm run lint`
- [x] `git diff --check`

## Coordinator Review（2026-08-27）

- Worker-1のReport、Summary、Task定義、D3の実際のGroup Branch差分を照合し、Taskを`ACCEPTED`とした。Runtime上のTaskも`ACCEPTED`である。
- D3差分は`project-list-read-model.ts`、専用Unit Test、専用DB Integration Test、Summaryの4ファイルに限定されている。D2のProject作成Transaction、D1のMembership／Audit Append、Schema／Migration、Role／Capability、UIは変更されていない。D0の未追跡成果物も保持されている。
- Read ModelはACTIVEなApplication SessionからUserを解決し、Membership側でUser、`ACTIVE`、`leftAt=null`、必要時のProject IDを同時に条件化する。退出済み、REVOKED、別User、未参加Project、失効Sessionは空結果とし、Project IDだけによる存在照会を行わない。返却項目はProject IDと表示名だけである。
- Workerの専用loopback `awop_test`での明示Opt-in DB Integration、複数Project分離、LEFT／REVOKED除外、別User除外、Session失効後の空結果、越境Filter拒否、Fixture Cleanup成功を確認した。接続値、Credential、Fixture ID、Raw Logは記録していない。
- Coordinator側でも`npm run db:generate`、`npm run typecheck`、`npm run lint`、`npm test`（160件中143成功、17 Skip、失敗0）、D3対象Unit（5件成功）、非Opt-in D3 Integration（1件Skip）、`git diff --check`を再実行して成功した。D3対象ファイルのStrict compileも確認した。
- D3の受入はGroup Branch上の子チケット完了を示すものであり、親Ticketの完了または`main`への統合を示さない。親ACとWave末尾品質レビューを別途確認する。
