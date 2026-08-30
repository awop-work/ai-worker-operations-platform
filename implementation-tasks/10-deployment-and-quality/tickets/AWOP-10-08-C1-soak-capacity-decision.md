# AWOP-10-08-C1: Soak・再起動・VPS容量判定

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1、18.5、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：Release Readiness
- 親チケット：AWOP-10-08
- 依存：AWOP-10-08-C0、B-04 Revision 1

## 目的

Soak、VPS再起動、Memory圧迫を実施し、B-04の固定Quotaを変えずに結果を記録する。2GB不合格時は4GBまたはB-07で承認された構成との比較を記録する。

## 対象

- [ ] Soak Testを実施する
- [ ] VPS再起動後整合性を確認する
- [ ] Memory圧迫を試験する
- [ ] 2GB／4GB／Quota変更を比較する
- [ ] Project 1 GiB、添付25 MiB、構造化Artifact1 MiBのQuota超過拒否と自動削除なしを確認する
- [ ] Backup世代の3成功保持、4世代目後の最古削除、失敗時の最終成功保持を容量影響として確認する

## 受け入れ条件

- [ ] 承認済み閾値で判定する
- [ ] 容量不足をApplication分散化で隠さない
- [ ] 不合格時の代替案をEvidence付きで記録する
- [ ] B-04固定値の変更とB-07未承認のVPS／外部Backup選定を混同しない

## 検証

- [ ] Soak／Restart／Memory Test
- [ ] B-04のQuota、Backup世代保持、失敗時保持のSoak／容量Test
