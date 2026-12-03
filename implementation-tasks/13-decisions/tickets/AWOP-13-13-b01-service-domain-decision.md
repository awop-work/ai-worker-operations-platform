# AWOP-13-13: B-01 Service名・Domain決定の正式反映

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/13-decisions.md` 21.2、`requirements/10-deployment-and-quality.md` 17.1
- 対応AC：B-01承認・反映Gate
- 依存：なし（Product責任者と運用担当によるB-01 Revision 1の承認済み）

## 目的

B-01で承認されたService名とDomain表記を決定管理簿、要件、影響Ticketへ同じ変更で反映し、Brandingと公開構成の後続実装が同じ正本を参照できる状態にする。

## 承認済み決定

- Service表示名：`AWOP`
- 正式展開名：`AI Worker Operations Platform`
- CLI名：`awop`（名称の予約だけを記録し、本TicketではCLIを実装しない）
- Production origin：`https://awop.app`
- URL構成：`app.awop.app`等の別Application subdomainを初期リリースでは設けず、`https://awop.app/`をLanding／Login、認証後の画面も同じOrigin配下のRouteで提供する
- 招待URLとTLS対象：招待URLは`https://awop.app`配下、TLSのDomainは`awop.app`
- 第一候補を取得できない場合：代替Domainへ自動移行せずB-01を再度`OPEN`にして再決定する。取得価格が受容できない場合も同じ扱いとする
- Domain取得状況の調査Evidence：2026-08-30時点でGoogle Registry RDAPの`awop.app`照会はnot foundだったため取得可能性がある。ただし、最終的な取得可否と価格は契約時にRegistrarで再確認する
- 承認日時：`2026-08-30T13:07:46Z`
- 決定責任者：利用者が`Product責任者`として承認
- 必須Review：同じ利用者が`運用担当`として承認

## Write Scope

- `implementation-tasks/13-decisions/open-decisions.md`
- `requirements/13-decisions.md`
- `requirements/10-deployment-and-quality.md`
- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-04-action-screens.md`
- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-07-invite-mail-adapter.md`
- `implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-01-staging-tls.md`
- `implementation-tasks/summaries/tickets/13-decisions/AWOP-13-13/`

Workerは本Ticketの状態、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`、Decision Checker、Product Source、Test、Runbook、他のB項目を変更しない。`open-decisions.md`のB-07は、B-01で確定したDomain名との不整合だけを直し、状態は`OPEN`のまま維持する。

## 対象

- [x] `open-decisions.md`のB-01をRevision 1の`APPROVED`へ更新し、最終決定値、承認記録、Decision Hash、承認履歴を同じ正規化値で記録する
- [x] `requirements/13-decisions.md`へB-01の承認済み名称、Domain、URL構成、再決定方法を反映する
- [x] `requirements/10-deployment-and-quality.md`の独自`.com`方針を`awop.app`へ更新し、Registrar、契約、料金はB-07で未決定であることを維持する
- [x] `AWOP-09-04`、`AWOP-09-07`、`AWOP-10-01`へ、それぞれが利用するBranding、招待URL、TLS Domainの決定値とB-01承認参照を反映する
- [x] B-07の現行初期値に残る独自`.com`またはDomain名未確定というB-01との不整合だけを更新し、事業者、料金、契約、Data地域、Backup先は未承認のまま残す
- [x] Worker Summaryへ変更Path、承認値、検証結果、未決定のB-07境界を記録する

## 対象外

- Domainの購入、Registrar契約、DNS設定、TLS証明書の取得、外部Resource作成
- VPS、Registrar、Mail配信事業者、送信元Email address、料金、Data地域の決定
- B-02〜B-08の承認
- Application、CLI、Runner、Mail Adapter、Stagingの実装
- `app.awop.app`、`.com`代替候補、未承認の環境別Domainを追加すること

## 受け入れ条件

- [x] B-01が`APPROVED`で、Revision、決定責任者、必須Review、最終決定値、Decision Hash、最新承認履歴が一致する
- [x] Service名、正式展開名、Production origin、同一Origin構成、招待URL、TLS対象、取得不能時の再決定方法が正本と影響Ticketで矛盾しない
- [x] B-01とB-07の責務が分離され、B-07と外部Resource作成Gateは`OPEN`のまま維持される
- [x] 影響範囲に、Production Domainを`.com`とする古い確定表現またはDomain名未確定という表現が残らない
- [x] 外部Serviceへの接続、契約、購入、Resource作成を行っていない
- [x] 変更がWrite Scope内に限定される

## 検証

- [x] `npm run check:decisions`を実行し、B-01固有エラーがないことを確認（既存の`AWOP-10-16`重複と工数集計不整合はBaseline例外）
- [x] Write Scope内の`.com`、`Domain名は未確定`、`実取得Domain`の残存検索と文脈確認
- [x] 影響TicketからB-01の決定値と承認Evidenceを追跡できることを確認
- [x] B-07が`OPEN`、最終決定値が`未承認`、Decision Hashが`-`のままであることを確認
- [x] `git diff --check`

## Coordinator実行記録

- Group：AWOP-13-13
- Integration target：`main`
- Group Branch：`codex/awop-13-13-b01-decision`
- 所有者：Coordinator
- Base commit：`8c763342884ded95110524af6aed28373d70a92a`
- Worktree：B-01専用Worktree
- Child Task：AWOP-13-13、担当WorkerはDispatch時に決定

## 実装メモ

Decision Hashは既存Checkerの正規化規則で計算する。Domain調査は承認判断の参考Evidenceであり、本Ticket中に外部URLやRaw responseを承認履歴のEvidence欄へ転載しない。承認履歴のEvidenceには本TicketのRepository相対Pathを使う。

## Coordinator受入Evidence

- Worker attempt 3の`completed` Report、実差分、2件のSummaryを確認した。
- B-01の現在値と承認履歴のDecision Hashが`sha256:c2b21ddbb111a8965d1feb7aed20de04068286d7d1cccf330bd79aa3a32400bf`で一致することを確認した。
- 6つの反映先でService名、Production origin、同一Origin、招待URL、TLS対象、再決定条件が一致し、B-07は`OPEN`、最終決定値`未承認`、Decision Hash`-`を維持している。
- `npm run check:decisions`と3つの個別Checkerを実行した。失敗は既存の`AWOP-10-16`重複、既存の子工数・P0集計不整合だけで、B-01固有エラーはないためBaseline例外として受入した。
- 旧`.com`確定表現の対象検索と`git diff --check`は成功し、外部Service接続・契約・購入・Resource作成がないことを差分とReportで確認した。
