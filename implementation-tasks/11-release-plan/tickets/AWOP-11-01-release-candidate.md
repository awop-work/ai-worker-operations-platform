# AWOP-11-01: Release CandidateとFeature Freeze

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.1、19.5
- 対応AC：Release Readiness
- 依存：AWOP-01〜AWOP-10の基準機能

## 目的

同じBuild、Migration、設定を受け入れ試験と公開判断に使えるよう固定する。

## 対象

- [ ] Release Commit、Build、Migration、設定Versionを記録する
- [ ] 未完了の追加機能を無効化する
- [ ] Feature Freeze後に許可する変更種別を記録する

## 対象外

- 19.3の新機能
- Security条件を緩める例外

## 受け入れ条件

- [ ] Data Modelと外部連携をFreeze後に追加しない
- [ ] 全Test結果を一つのRelease Candidateへ追跡できる
- [ ] Scope変更は承認者、理由、影響を記録する

## 検証

- [ ] Build再現確認
- [ ] Migration一覧確認
- [ ] 追加機能無効化確認

## 実装メモ

既存のBuild情報と追跡表を使う。Release管理用の新しいServiceは作らない。
