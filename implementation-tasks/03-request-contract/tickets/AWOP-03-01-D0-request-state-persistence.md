# AWOP-03-01-D0: Request状態・永続化契約

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/03-request-contract.md` 6.1〜6.3
- 対応AC：AC-01
- 親チケット：AWOP-03-01
- 依存：AWOP-01-03、AWOP-01-04、AWOP-02-07

## 目的

承認前Requestの状態、所有者、Version、取下げ可能性とConversationの非公開境界を、後続APIが利用できる永続化契約として固定する。

## 対象

- [ ] REQUEST_INTAKE、CLARIFYING、CONTRACT_DRAFT、AWAITING_REQUESTER_APPROVAL、APPROVEDを保存する
- [ ] 許可するRequest状態遷移と操作者を定義する
- [ ] Requester、Project、期待Versionを永続化境界へ含める
- [ ] Request ConversationをProject公開Recordから分離して保存する
- [ ] 承認前取下げを表す状態・履歴契約を定義する
- [ ] 状態更新へ期待Version検査を適用する

## 対象外

- Browser/APIのRequester認可と存在秘匿
- Audit Eventとの接続
- Supervisor実行、Task作成、Human Gate、画面、Runner、Map、Cancel

## 受け入れ条件

- [ ] 親チケットで必要な承認前状態と遷移を永続化できる
- [ ] ConversationがProject公開Recordとして取得される構造にならない
- [ ] 不正遷移と古いVersionによる更新を永続化境界で拒否できる
- [ ] 取下げ後にClarifyingやApprovalへ戻せない契約になっている

## 検証

- [ ] Unit Test：状態遷移、期待Version、取下げ
- [ ] DB Integration Test：RequestとConversationの分離、Project Scope
- [ ] 不正遷移、stale Version、Project越境の否定Test

## 実装メモ

RequestとConversation専用の最小Schemaに限定し、汎用Chat基盤や任意状態機械を追加しない。D1がRequester認可、API、Auditをこの契約へ接続する。
