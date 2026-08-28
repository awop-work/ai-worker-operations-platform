# AWOP-09-01-C0: 内部API Schema・Version・Error契約

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.1
- 対応AC：AC-03、AC-08、AC-13、AC-17、20.1
- 親チケット：AWOP-09-01
- 依存：AWOP-01-02、AWOP-02-07

## 目的

BrowserとRunnerが共通利用するRequest／Response／Error／Schema Version／Size上限を一つの内部API契約として固定する。

## 対象

- [ ] RequestとResponseの共通Schemaを定義する
- [ ] Error Codeと公開可能なError Payloadを定義する
- [ ] Schema Versionと未対応Version時の拒否規則を定義する
- [ ] Payload Size上限と検証順序を定義する
- [ ] Operation ID等の共有Envelopeとの結合を定義する
- [ ] Server検証とClient型が同一Schemaを参照できる構成にする
- [ ] Secret、Token、ローカル絶対PathをErrorへ含めない契約をTestする

## 対象外

- Browser Session／Runner Credentialの具体的Middleware
- 各EndpointのProject Scope認可
- 各Domainの状態変更規則、外部API Token

## 受け入れ条件

- [ ] BrowserとRunnerが同じSchema VersionとError規則を利用できる
- [ ] 未対応Versionと不正Payloadを状態変更前に拒否できる
- [ ] Size上限超過を状態変更前に拒否できる
- [ ] ErrorへSecret、Token、ローカル絶対Pathを含めない

## 検証

- [ ] API Schema契約Test
- [ ] Version、Payload不正、Size上限の否定Test
- [ ] Error PayloadのSecret／Token／絶対Path非含有Test

## 実装メモ

一つのSchema定義からServer検証とClient型を共有し、Browser用／Runner用に契約を複製しない。C1が認証境界とProject Scopeを接続する。
