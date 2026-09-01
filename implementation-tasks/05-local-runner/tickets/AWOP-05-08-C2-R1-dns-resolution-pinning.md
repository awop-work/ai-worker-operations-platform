# AWOP-05-08-C2-R1: DNS解決結果の検証・接続先固定

- 状態：BACKLOG
- 優先度：P0
- 見積もり：2人日（PRレビュー追補）
- 種別：受入レビュー追補
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7、[ADR 0003](../../../docs/adr/0003-local-runner-safety-boundary.md)
- 対応AC：AC-21、20.1共通安全確認
- 親チケット：AWOP-05-08
- 対象Ticket：AWOP-05-08-C2
- 依存：AWOP-05-08-C2、AWOP-05-01-P3

## 目的

DNS hostnameの文字列とoriginがallowlistに一致することだけを根拠に`ALLOW`を返さず、接続時に得られたA／AAAA結果を検証し、同じ解決結果を接続側へ固定してDNS rebindingと解決結果のTOCTOUを避けるApplication-level契約を追加する。

## Write Scope

- `src/local-runner/egress-policy.ts`
- `tests/unit/awop-05-08-egress-policy.test.ts`
- `tests/integration/awop-05-08-egress-policy.test.ts`
- `implementation-tasks/summaries/AWOP-05-08-C2-R1/`（新規Summaryのみ）

`src/local-runner/main.ts`、`src/local-runner/task-execution.ts`、C0／C1／C3 Source、Credential Store／Keychain、新しいFirewall／Network Extension／privileged helper、外部Service接続、Ticket statusは変更しない。任意のRepository commandの直接socketをOSで遮断するProduction boundaryはAWOP-05-08-I1と適切なRelease Evidenceで扱う。

## 対象

- [ ] DNS allowlistの接続前判定に、制御可能なResolverとA／AAAAの全結果検証を追加する
- [ ] 解決結果にloopback、LAN、link-localまたはその他の不許可Addressが含まれる場合にfail-closedとする
- [ ] 許可されたDNS接続で検証済みAddress集合を接続側へ渡し、接続中に別のDNS lookupへ差し替えない契約を作る
- [ ] 許可結果の後にprivate Addressへ切り替わるDNS rebinding、Resolver failure、空結果を否定Testで確認する
- [ ] Provider／Repository channel分離、default deny、child／grandchildのimmutable Policy継承を維持する

## 対象外

- 任意child／grandchildの直接socket、`curl`、`http.get`をOSで強制遮断するNetwork boundary
- macOSの新しいFirewall／Network Extension、署名、notarization、配布
- 実Provider、実Repository、外部DNS、実Credential、実利用者データ
- 実Runner Task起動経路へのComposite接続

## 受け入れ条件

- [ ] DNS hostnameはorigin完全一致だけでは`ALLOW`にならず、全A／AAAA結果を検証してから許可される
- [ ] Resolverがprivate Addressを返す、失敗する、または結果が空の場合、接続側へRequestを渡さずdeny／fail-closedとなる
- [ ] 許可時の接続は検証済みの解決結果を固定して使い、再解決によるDNS rebindingを受け入れない
- [ ] IPv4／IPv6、localhost、LAN、link-local、Provider／Repository分離の既存Policyを壊さない
- [ ] 直接socketをOSで遮断できることを、このApplication-level Ticketの成功Evidenceへ混ぜない

## 検証

- [ ] Unit Test：A／AAAA結果、private Address、Resolver failure、empty result、channel分離
- [ ] Integration Test：合成Resolverによる許可結果からprivate Addressへのrebind、child／grandchild Policy継承
- [ ] 変更ModuleのTypecheck、対象Lint、`git diff --check`

## 実装メモ

外部DNSや外部Serviceへ接続せず、Resolverを注入した合成結果で検証する。Application-level callbackだけでは任意Commandの直接socketを止められないため、OS-level egress boundaryが利用できないRunnerはI1の起動前Gateで`DISABLED`にする。
