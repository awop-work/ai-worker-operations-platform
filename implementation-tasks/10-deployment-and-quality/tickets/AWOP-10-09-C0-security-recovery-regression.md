# AWOP-10-09-C0: Security・Recovery横断回帰

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18
- 対応AC：AC-17、20.1、Release Readiness
- 親チケット：AWOP-10-09
- 依存：AWOP-10-03〜AWOP-10-08

## 目的

Project分離、Credential失効、未検証統合、Secret非記録とBackup→Restore→Rollback→VPS再起動を横断回帰する。

## 対象

- [ ] Security境界を回帰する
- [ ] Backup、Restore、Rollback、再起動を連続実行する
- [ ] 復旧後の旧Execution／Credential拒否を確認する

## 受け入れ条件

- [ ] 承認済みRPO／RTO内で復旧できる
- [ ] 復旧後に旧Execution／Credentialを受理しない
- [ ] 個別TicketのTestを再利用する

## 検証

- [ ] Security回帰／Recovery演習

## 2026-09-29 Coordinator確認

運用担当の決定により、2026-10-09のハッカソンDemoを最優先し、実Backup取得・復元演習は初回リリースの受け入れ条件から外す。これらの演習は10月9日の終了後に実施する。本Ticketは未実施の作業を残すためTODOを維持するが、実Backup・復元演習の未完了を初回Demoの開始を止める条件にしない。B-04 Revision 2と要件10・12・11の本番運用向け復元条件は、Demo向けの延期と区別して保持する。

先行する局所確認では、Control Plane PR #112のHeadで既存Testを再利用し、認証Session／CSRFの6件と復元世代・旧状態失効のUnit Test 13件が成功した。これは実Backup取得・復元演習の代替Evidenceではない。次の作業は10月9日のDemoに必須な経路を優先する。
