# AWOP-10-09: Security、Recovery試験と技術Runbook

- 状態：TODO
- 優先度：P0
- 見積もり：8人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18
- 対応AC：AC-17、20.1、Release Readiness
- 依存：AWOP-10-03〜AWOP-10-08

## 目的

Security、整合性、復旧性の横断条件を試験し、運用者が再現できる技術手順へまとめる。

## 対象

- [ ] Project分離、Credential失効、未検証統合、Secret非記録を確認する
- [ ] Backup、Restore、Rollback、VPS再起動を連続実行する
- [ ] Deploy、Restore、Rollback、Alert対応の技術Runbookを作る

## 対象外

- Release Candidate選定と展示用説明
- 外部Penetration Test

## 受け入れ条件

- [ ] 承認済みRPOとRTO内で復旧できる
- [ ] 復旧後に古いExecutionとCredentialを受理しない
- [ ] 実装担当以外がRunbookを実行して同じ結果を得られる

## 検証

- [ ] Security回帰Test
- [ ] RestoreとRollback演習
- [ ] Runbook再現確認

## 実装メモ

個別チケットのTestを再利用し、新しい試験Frameworkを追加しない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-10-09-C0](./AWOP-10-09-C0-security-recovery-regression.md) | 4 | 親の先行依存 | TODO |
| [AWOP-10-09-C1](./AWOP-10-09-C1-technical-runbook-repro.md) | 4 | C0 | TODO |

合計8人日。C0→C1の順で進め、既存Testを再利用する。
