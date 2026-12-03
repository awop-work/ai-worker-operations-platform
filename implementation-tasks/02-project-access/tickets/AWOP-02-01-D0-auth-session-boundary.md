# AWOP-02-01-D0: OAuth State／Application Session保存方式の境界判断

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/02-project-access.md` 4.2、`requirements/09-interface-and-artifacts.md` 15.1・15.3、`requirements/10-deployment-and-quality.md` 18.3
- 対応AC：AC-20、20.1共通安全確認
- 親チケット：AWOP-02-01
- 依存：AWOP-01-02、AWOP-01-03、AWOP-01-06

## 目的

OAuth transaction、Application Session、Browser境界の責務と保存方式を実装前に固定し、後続TicketがPackage、Schema、Migration、具体的なSession methodを推測して実装しない状態にする。

## 対象

- [x] OAuth Stateをserver-side persistenceまたはcookie-backed transportのどちらで扱うか、その選択理由、保存対象、信頼境界を決定する
- [x] Application Sessionをserver-side persistenceまたはcookie-backed transportのどちらで扱うか、OAuth Stateとは独立した判断として選択理由、保存対象、信頼境界を決定する
- [x] OAuth Stateの短期有効性、callbackとのbinding、one-time consume、replay／tamper／expiry時の失敗契約を決定する
- [x] Application Sessionのissue、refresh／rotation、expiry、logout、revocation、restore後の失効境界を決定する
- [x] Provider設定、callback allowlist、OAuth Tokenの利用後破棄、安全なError／Logの境界を決定する
- [x] State保存方式とSession保存方式の4組合せごとに、D2のApplication Session／条件付きState persistence、D3のBrowser Cookie／CSRF、D1のOAuth Route／Identity統合の契約と非重複Write Scopeを記録する

## Write Scope

- `docs/adr/0005-auth-session-boundary.md`

このTicketでは上記ADR以外の製品Code、Schema、Migration、Package、Route Handler、UIを変更しない。

## 対象外

- OAuth開始／callback、GitHub API呼出し、User upsert、Application Sessionの製品実装
- Application SessionまたはOAuth StateのSchema／Migration、Session method、認証Packageの選定・導入
- Browser Session Cookieのserialization、CSRF middleware、Logout Route Handler、表示名画面
- Project、Membership、Role、Capability、Repository Scope、Runner Credential、Invite／Mail、横断E2E

## 受け入れ条件

- [x] State保存方式とApplication Session保存方式が別々の判断事項として記録され、片方の選択がもう片方の保存方式を暗黙に決めない
- [x] Stateの生成・binding・expiry・one-time consume・失敗時の安全な状態遷移を、生成主体、検証主体、保存境界とともに追跡できる
- [x] server-side Stateを選んだ場合はD2がState persistenceを所有し、cookie-backed Stateを選んだ場合はD1がOAuth scope内のtransportだけを所有することが明記される
- [x] server-side Application Sessionを選んだ場合はD2が必要最小限のSession persistenceを所有し、cookie-backed Application Sessionを選んだ場合はD2がSession persistence Schema／Migrationを先行追加しないことが明記される
- [x] Application Sessionのissue、rotation、expiry、logout、revocation、restore後失効と、D2／D3／D1の責務境界が追跡できる
- [x] Provider設定、callback allowlist、OAuth Tokenの破棄、Error／Logのredaction境界が決定または未決定として明記され、Secret、Credential、Token、Cookieの値を記録しない
- [x] D2、D3、D1の後続実装・否定Test・統合Testが重複しないWrite Scopeと依存順で記録される

## 検証

- [x] AWOP-02-01、Requirements、関連Decision、Schema、既存SourceのCoverage確認
- [x] server-side／cookie-backedの選択、未決定項目、Trust Boundary、親ACの分担確認
- [x] ADRの参照Pathと後続Ticket Write Scopeの存在・重複なし確認
- [x] `git diff --check`

## 実装メモ

D0は境界判断だけを行う。OAuth StateとApplication Sessionの保存方式は別々に選択するが、認証Package、Schema、Migration、具体的なtransport／Session methodは決めず、承認された契約を使うD2／D3／D1へ委ねる。GitHub Loginは本人識別だけに使い、Repository ScopeやGit認証情報をこのTicketへ持ち込まない。

## Coordinator Review

`awop-02-01-d0-auth-session-boundary-20260825`のReport、実差分、Summary、正式Ticket、親AC、依存Ticketを照合し、D0を受け入れた。

- OAuth StateとApplication Sessionは独立した判断として、両方をserver-side persistenceへ固定した。State／Session materialはdigestと必要最小限のmetadataだけをServer側へ保存し、Browser／Provider境界の値をError／Log／Fixtureへ残さない契約を確認した。
- Stateのbinding、短期有効性、one-time consume、replay／tamper／expiry、restore世代不一致の失敗契約、Sessionのissue／rotation／expiry／logout／revocation／restore後失効を確認した。
- D2、D3、D1の責務と非重複Write Scope、およびserver-side／cookie-backedの4組合せを確認した。具体的な期限値、Cookie属性、CSRF方式、Provider設定、鍵管理は未承認事項としてOwnerと次のGateが記録されている。
- Workerの実変更は`docs/adr/0005-auth-session-boundary.md`と担当Summaryだけであり、製品Code、Schema、Migration、Package、Route、UI、既存Summaryは変更されていない。既存のdirty差分は保持した。
- Coordinator側で`npm run check:decisions`（Decision 24件、Ticket ID 152件、Traceability 23 AC行、正規化P0 983人日）、`git diff --check`、新規FileのWhitespace／機密・絶対Path検査を再確認した。

具体的な未承認値はD2／D3／D1の実装開始Gateとして残るため、親Ticket AWOP-02-01は`IN_PROGRESS`を維持する。

- [D0実行Summary](../../summaries/tickets/02-project-access/AWOP-02-01/20260824T201747Z-worker-1.md)
