# AWOP-05-08-C2-R1: DNS解決結果の検証・接続先固定

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（PRレビュー追補）
- 種別：受入レビュー追補
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7、[ADR 0003](../../../decisions/0003-local-runner-safety-boundary.md)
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
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-08-C2-R1/`（新規Summaryのみ）

`src/local-runner/main.ts`、`src/local-runner/task-execution.ts`、C0／C1／C3 Source、Credential Store／Keychain、新しいFirewall／Network Extension／privileged helper、外部Service接続、Ticket statusは変更しない。任意のRepository commandの直接socketをOSで遮断するProduction boundaryはAWOP-05-08-I1と適切なRelease Evidenceで扱う。

## 対象

- [x] DNS allowlistの接続前判定に、制御可能なResolverとA／AAAAの全結果検証を追加する
- [x] 解決結果にloopback、LAN、link-localまたはその他の不許可Addressが含まれる場合にfail-closedとする
- [x] 許可されたDNS接続で検証済みAddress集合を接続側へ渡し、接続中に別のDNS lookupへ差し替えない契約を作る
- [x] 許可結果の後にprivate Addressへ切り替わるDNS rebinding、Resolver failure、空結果を否定Testで確認する
- [x] Provider／Repository channel分離、default deny、child／grandchildのimmutable Policy継承を維持する

## 対象外

- 任意child／grandchildの直接socket、`curl`、`http.get`をOSで強制遮断するNetwork boundary
- macOSの新しいFirewall／Network Extension、署名、notarization、配布
- 実Provider、実Repository、外部DNS、実Credential、実利用者データ
- 実Runner Task起動経路へのComposite接続

## 受け入れ条件

- [x] DNS hostnameはorigin完全一致だけでは`ALLOW`にならず、全A／AAAA結果を検証してから許可される
- [x] Resolverがprivate Addressを返す、失敗する、または結果が空の場合、接続側へRequestを渡さずdeny／fail-closedとなる
- [x] 許可時の接続は検証済みの解決結果を固定して使い、再解決によるDNS rebindingを受け入れない
- [x] IPv4／IPv6、localhost、LAN、link-local、Provider／Repository分離の既存Policyを壊さない
- [x] 直接socketをOSで遮断できることを、このApplication-level Ticketの成功Evidenceへ混ぜない

## 検証

- [x] Unit Test：A／AAAA結果、private Address、Resolver failure、empty result、channel分離
- [x] Integration Test：合成Resolverによる許可結果からprivate Addressへのrebind、child／grandchild Policy継承
- [x] 変更ModuleのTypecheck、対象Lint、`git diff --check`

## Coordinator Review

Worker-2 attempt-01のReport／Summaryと実差分を確認した。変更は`src/local-runner/egress-policy.ts`、対象Unit／Integration Test、C2-R1 SummaryのWrite Scope内に限定されている（C0-R1の差分および正式Ticket statusの変更は本Ticketの実装差分ではない）。DNS hostnameはorigin完全一致だけでは`ALLOW`にならず、注入ResolverのA／AAAA結果を全件正規化・検証する。空結果、Resolver失敗、形式不正、loopback／LAN／link-local等の不許可AddressをRequester到達前にdenyする。

許可時は検証済みAddress集合をfreezeした`EgressPinnedDestination`へ固定し、`requestThroughPinnedPolicy`がその集合を接続側へ渡す。合成rebindで次回解決結果がprivate Addressへ変わった場合もRequesterを呼ばないこと、Provider／Repository channel分離、default deny、child／grandchildの同一immutable Policy継承を確認した。

Coordinator側でもUnit 10件、Integration 2件、`npm run typecheck:runner`、`npm run typecheck:spikes`、Runner compiled build、対象Lint、`git diff --check`を再実行し成功した。外部DNS、実Service、実Credential、直接socket、OS-level egress遮断をEvidenceへ含めていないため、C2-R1を`DONE`として受け入れる。直接socketのOS強制遮断とPinned Destinationの実Runner接続はAWOP-05-08-I1／Release Evidenceで別途確認し、親AWOP-05-08およびProduction Runnerの有効化条件とは分離する。

## 実装メモ

外部DNSや外部Serviceへ接続せず、Resolverを注入した合成結果で検証する。Application-level callbackだけでは任意Commandの直接socketを止められないため、OS-level egress boundaryが利用できないRunnerはI1の起動前Gateで`DISABLED`にする。
