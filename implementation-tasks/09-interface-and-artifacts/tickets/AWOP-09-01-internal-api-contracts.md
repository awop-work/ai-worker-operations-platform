# AWOP-09-01: BrowserとRunnerの内部API契約

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：10人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.1
- 対応AC：AC-03、AC-08、AC-13、AC-17、20.1
- 依存：AWOP-01-02、AWOP-02-07

## 目的

BrowserとRunnerが同じ認可、Version、Error規則でControl Serverを利用できるようにする。

## 対象

- [ ] Browser SessionとRunner Credentialの認証境界を分ける
- [ ] Request、Response、Error Code、Schema Version、Size上限を定義する
- [ ] Project Scopeと対象Entityの対応を全Endpointで検査する

## 対象外

- 外部プログラム向けAPI Token
- 各Domainの状態変更規則

## 受け入れ条件

- [ ] 未参加Projectや失効Runnerからの要求を、存在を推測できない応答で拒否する
- [ ] 未対応Versionと不正Payloadを状態変更前に拒否する
- [ ] ErrorへSecret、Token、ローカル絶対Pathを含めない

## 検証

- [ ] API契約Test
- [ ] BrowserとRunnerの認可否定Test
- [ ] Size上限とSchema不正のTest

## 実装メモ

一つのSchema定義からServer検証とClient型を生成し、Browser用とRunner用の認証Middlewareだけを分ける。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-01-C0](./AWOP-09-01-C0-api-schema-version-error-contract.md) | 5 | AWOP-01-02 | DONE |
| ~~[AWOP-09-01-C1](./AWOP-09-01-C1-auth-scope-contract-integration.md)~~ | 5 | C0、AWOP-02-07 | DONE |
| ~~[AWOP-09-01-I1](./AWOP-09-01-I1-production-composition-bridge.md)~~ | 2 | C1、AWOP-03-01-D1、AWOP-09-10-C1 | DONE |

既存C0／C1は合計10人日。C0で共通Schema、Version、Error、Size上限を固定し、C1でBrowser／Runner認証境界とProject Scopeを全Endpointへ接続する。I1の追加2人日は既存C1へ二重計上せず、後続Integration作業として扱う。

既存Routeをprocess-owned Composition Rootへ接続する追加作業は、C1の工数へ二重計上せず、後続Integration Ticket [AWOP-09-01-I1](./AWOP-09-01-I1-production-composition-bridge.md)で扱う。
