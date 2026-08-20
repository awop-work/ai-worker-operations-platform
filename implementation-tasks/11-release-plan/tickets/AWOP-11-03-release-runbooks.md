# AWOP-11-03: Release Runbook一式

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：Release Readiness
- 依存：AWOP-10-09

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
