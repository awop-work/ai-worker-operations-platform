# AWOP-09-01-C1: Browser／Runner認証境界・Project Scope結合

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.1
- 対応AC：AC-03、AC-08、AC-13、AC-17、20.1
- 親チケット：AWOP-09-01
- 依存：AWOP-09-01-C0、AWOP-02-07

## 目的

C0の共通API契約へBrowser SessionとRunner Credentialの異なる認証境界を接続し、全EndpointでProject Scopeと対象Entityを検証する。

## 対象

- [ ] Browser Session用認証Middlewareを実装する
- [ ] Runner Credential用認証Middlewareを実装する
- [ ] Project Scopeと対象Entityの対応をEndpoint境界で検査する
- [ ] 未参加Projectや失効Runnerからの要求を存在秘匿応答で拒否する
- [ ] C0のVersion、Payload、Size検証を認証・状態変更前の適切な順序へ接続する
- [ ] BrowserとRunnerの認可契約Testを追加する

## 対象外

- 各Domainの状態変更規則
- 外部プログラム向けAPI Token
- 個別画面Component

## 受け入れ条件

- [ ] Browser SessionとRunner Credentialの認証境界が分離される
- [ ] 未参加Projectや失効Runnerから対象Entityの存在を推測できない
- [ ] 全EndpointでProject Scopeと対象Entityの対応を確認できる
- [ ] C0のSchema／Version／Size契約を迂回して状態変更できない

## 検証

- [ ] Browser／Runner認可のAPI契約Test
- [ ] Project越境、失効Runner、未参加Userの否定Test
- [ ] Version／Payload検証と認証境界の結合Test

## 実装メモ

共通API SchemaはC0を利用し、BrowserとRunnerで分けるのは認証Middlewareだけとする。Project Scope判定を各Domainへ重複実装しない。
