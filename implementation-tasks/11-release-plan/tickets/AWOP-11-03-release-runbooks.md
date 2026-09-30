# AWOP-11-03: Release Runbook一式

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：5人日
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：Release Readiness
- 依存：AWOP-10-09

## 先行着手範囲（2026-09-28）

AWOP-10-09は未完了。既存のDeploy、Rollback／Recovery判断、Backup Restore、Demo再生成の文書化済み手順を入力として、Release順に参照するRunbook草案だけを先行作成する。技術手順の正しさ、実測所要時間、別担当者による再現、実環境でのRollback／Demo初期化演習は依存先の受入後に検証し、未確認の項目を完了扱いにしない。

- 実行先Repository：spec
- 読み取り参照：`deployment/staging/README.md`、`docs/dev/rollback-recovery-decision.md`、`docs/dev/control-plane-recovery.md`、`docs/dev/migration-recovery.md`、`demo/awop-demo/README.md`（存在する場合）
- 対象外：既存技術Runbookと他Ticketの差分の編集、実Staging操作、GitHub操作、秘密値・Raw Logの記載

## Write Scope

- `docs/dev/release-operations.md`

## Coordinator回収（2026-09-28、attempt 1）

`docs/dev/release-operations.md`の草案を回収した。Release順の入口、既存Deploy／Rollback／Restore手順への参照、Demo初期化と停止時説明、破壊的操作の停止条件、所要時間の未計測表示、Secret非記録を確認した。相対参照先と空白差分を確認済み。AWOP-10-09の受入、別担当者による再現、Rollbackと実Demo初期化演習、所要時間実測は未確認であり、`IN_PROGRESS`を維持する。

## 目的

運用者が公開、Rollback、Demo初期化、障害説明を迷わず実行できるようにする。

## 対象

- [ ] Deploy、Rollback、Restoreの技術手順をRelease順へまとめる
- [ ] Demo初期化、疎通確認、停止時の代替説明を記載する
- [ ] 各手順へ判断条件、所要時間、Evidence保存先を付ける

## 対象外

- 技術手順の再実装
- 未承認の外部操作

## 受け入れ条件

- [ ] 別担当者がRunbookだけで各操作を完了できる
- [ ] 破壊的操作に対象と事前確認が明記されている
- [ ] SecretをRunbookへ記載しない

## 検証

- [ ] 別担当者による手順確認
- [ ] RollbackとDemo初期化の演習
- [ ] 所要時間の記録

## 実装メモ

既存のDeploy、Backup、Rollback手順を一つのRunbookから参照する。別の運用Orchestratorは導入しない。

## 2026-09-30 手順書整理

旧仕様Repositoryの`demo/`は削除済み。Runbookは受入済みAWOP-11-02-R2の`docs/dev/demo-project-reset.md`へ参照を更新し、専用ローカルDBに新規DEMO Projectを作る手順に揃えた。運用担当が初回Demoの受入から外した実Backup取得・復元演習は10月9日後に行う。草案の作成と参照更新だけでは本TicketをDONEにせず、未完了の再現確認を保持する。
