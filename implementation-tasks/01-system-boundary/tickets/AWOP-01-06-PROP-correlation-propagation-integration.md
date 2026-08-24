# AWOP-01-06-PROP: Operation Correlation実経路統合

- 状態：TODO
- 優先度：P0
- 見積もり：3人日（AWOP-01-06から未実施ACを移管。W2工数へ二重計上しない）
- 移管元：AWOP-01-06
- 対応要件：`requirements/01-overview.md` 3.2〜3.3、`requirements/09-interface-and-artifacts.md` 15.1・16.1〜16.4
- 依存：AWOP-01-06-D0、AWOP-01-06-D1、AWOP-03-01、AWOP-03-02、AWOP-09-01、AWOP-05-05、AWOP-05-06、AWOP-09-02
- 実行Wave：W12（W7〜W10の実経路実装と、統合Test Fixtureが揃った後）

## 目的

共有Correlation Contextと安全なStructured Logを、既に存在するOperation経路へ接続し、一つのOperationがWeb、Controller、Runnerで同じCorrelationとして観測できる状態にする。

## 対象

- [ ] 既存のWeb Operation入口、Controller ingress、Runner command／session境界で共有Validatorを利用する
- [ ] `requestId`、`taskId`、`executionId`、`operationId`、`sessionId`を、承認済みMessage契約の範囲で同じOperationに関連付ける
- [ ] Web→Controller→Runnerの代表Operationを一つ通す統合Testを追加し、各境界で同じCorrelationを確認する
- [ ] 実経路のStructured Logが共有Validator／安全なProjectionを利用し、Secret、Token、Cookie、Credential、ローカル絶対Path、未加工Payloadを記録しないことを確認する

## 対象外

- API認証、Project Scope、Request／Taskの業務状態遷移の新規設計
- Runner Session、Journal、Durable Command、Heartbeat、OFFLINE／WAITINGの本体実装
- HTTP／WSS Header、Frame、認証Wire形式、Retry／Backoff、TTL、B-08値の未承認状態からの決定
- 共有Validator、Envelope、Operation Identityの再実装
- Release全体のAC Report、他領域の横断E2E

## 受け入れ条件

- [ ] 承認済みのWeb／Controller／Runner実装へ接続し、未検証ContextをDomain処理へ渡さない
- [ ] 代表Operationの統合Testが、Web、Controller、Runnerの各境界で同一Correlationを観測できる
- [ ] 実経路のStructured LogにSecret、Token、Cookie、Credential、ローカル絶対Path、未加工Payloadが含まれない
- [ ] 既存のAPI／認証／Runner Transport／Journalの責任を重複実装せず、未承認Wire仕様を追加しない
- [ ] Summaryに実差分、統合Test、Evidence、未確認事項を記録する

## 検証

- [ ] 対象実装のTypecheck、Lint、Unit／Integration Test
- [ ] Web→Controller→Runner代表経路のCorrelation一致Test
- [ ] 不正／欠落Contextが既存の境界規則に従って副作用前に拒否されることの確認
- [ ] `git diff --check`

## 実装メモ

AWOP-01-06は共有基盤の受入で完了している。このTicketは、W7〜W10で各担当Ticketが実装した入口を後から一つの統合経路へ接続する。具体的なPath、Header、Frame、認証、Retry、TTLは、依存Ticketで承認された契約だけを利用する。依存が未完了の間はDispatchしない。
