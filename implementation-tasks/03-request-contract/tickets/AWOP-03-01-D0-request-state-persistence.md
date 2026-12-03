# AWOP-03-01-D0: Request状態・永続化契約

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/03-request-contract.md` 6.1〜6.3
- 対応AC：AC-01
- 親チケット：AWOP-03-01
- 依存：AWOP-01-03、AWOP-01-04、AWOP-02-07-D0

## 目的

承認前Requestの状態、所有者、Version、取下げ可能性とConversationの非公開境界を、後続APIが利用できる永続化契約として固定する。

## Write Scope

- `src/control-server/request/request-state.ts`
- `src/control-server/persistence/request-repository.ts`
- `tests/unit/request-repository.test.ts`
- `tests/integration/awop-03-01-request-persistence.test.ts`
- `tsconfig.repository-remaining.json`のD0 Test登録部分だけ
- `implementation-tasks/summaries/tickets/03-request-contract/AWOP-03-01-D0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ
- `implementation-tasks/03-request-contract/tickets/AWOP-03-01.md`（Coordinator作成済みの依存／開始記録。Workerは変更しない）
- `implementation-tasks/EXECUTION_ORDER.md`（Coordinator作成済みのW7 Gate記録。Workerは変更しない）

`prisma/models/request-contract.prisma`と既存MigrationはRead Scopeとし、Schema／Migrationは変更しない。API Route、Requester認可、Audit Writer、`package.json`は変更しない。

## 対象

- [x] REQUEST_INTAKE、CLARIFYING、CONTRACT_DRAFT、AWAITING_REQUESTER_APPROVAL、APPROVEDを保存する
- [x] 許可するRequest状態遷移と操作者を定義する
- [x] Requester、Project、期待Versionを永続化境界へ含める
- [x] Request ConversationをProject公開Recordから分離して保存する
- [x] 承認前取下げを表す状態・履歴契約を定義する
- [x] 状態更新へ期待Version検査を適用する

## 対象外

- Browser/APIのRequester認可と存在秘匿
- Audit Eventとの接続
- Supervisor実行、Task作成、Human Gate、画面、Runner、Map、Cancel

## 受け入れ条件

- [x] 親チケットで必要な承認前状態と遷移を永続化できる
- [x] ConversationがProject公開Recordとして取得される構造にならない
- [x] 不正遷移と古いVersionによる更新を永続化境界で拒否できる
- [x] 取下げ後にClarifyingやApprovalへ戻せない契約になっている

## 検証

- [x] Unit Test：状態遷移、期待Version、取下げ
- [x] DB Integration Test：RequestとConversationの分離、Project Scope
- [x] 不正遷移、stale Version、Project越境の否定Test

## 実装メモ

RequestとConversation専用の最小Schemaに限定し、汎用Chat基盤や任意状態機械を追加しない。D1がRequester認可、API、Auditをこの契約へ接続する。

Ticket IDに依存するnpm commandは追加せず、既存の汎用Build／Test入口または直接Commandで検証する。AWOP-02-07-D0の共通Project Scope契約を永続化境界に使用し、Browser／Runner認証結合はD1へ残す。

## Coordinator実行記録

- 開始Wave：W7
- Integration target：`main`（開始時ref：`5bd0b1a`）
- Group Branch：`codex/awop-03-01-d0`
- Scope：Request状態・Version・Conversation分離の永続化とUnit／DB Testだけを予約し、D1の認証／API／Auditと分離する

## Coordinator Review

実差分、Unit Test 8件、専用`awop_test`でのDB Integration Test 5件（5 PASS、0 FAIL、0 SKIP）を確認した。Request状態、Project Scope、Version競合、Conversation分離、Project越境拒否、取下げ終端契約が受け入れ条件を満たすため完了とする。
