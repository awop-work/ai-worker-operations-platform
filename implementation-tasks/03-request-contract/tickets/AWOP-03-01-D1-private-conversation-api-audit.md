# AWOP-03-01-D1: 非公開Conversation・認可・Audit結合

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/03-request-contract.md` 6.1〜6.3
- 対応AC：AC-01
- 親チケット：AWOP-03-01
- 依存：AWOP-03-01-D0、AWOP-02-07、AWOP-09-10-C0

## 目的

D0のRequest永続化契約へRequester限定の作成・取得、存在秘匿、取下げ、Auditを接続し、親チケットの外部境界を完成させる。

## 対象

- [ ] Requesterだけが承認前RequestとConversationを作成・取得できる認可を実装する
- [ ] Project Adminを含む他UserへRequestの存在を推測できない応答を返す
- [ ] 承認前の取下げ操作をAPIからD0の状態契約へ接続する
- [ ] 状態変更へ期待Versionを伝播する
- [ ] Request状態変更と取下げをAuditへ記録する
- [ ] DBとAPIを結ぶIntegration Testを追加する

## 対象外

- Supervisor実行、Task作成、Human Gate
- 承認後の画面Component、Runner、Map、Cancel、横断E2E

## 受け入れ条件

- [ ] Requesterだけが承認前RequestとConversationを取得できる
- [ ] 他Userや他ProjectからRequestの存在を推測できない
- [ ] 不正遷移とstale Versionを状態変更前に拒否する
- [ ] 取下げ後にClarifyingやApprovalへ進めない
- [ ] 状態変更と取下げのAuditをProject Scope付きで確認できる

## 検証

- [ ] API Integration Test
- [ ] 他User、Project越境、不正遷移、同時更新の否定Test
- [ ] Audit Eventの契約Test

## 実装メモ

D0の状態・永続化契約を正本とし、API側へ別の状態判定を複製しない。Project公開一覧や汎用Conversation APIを追加しない。
