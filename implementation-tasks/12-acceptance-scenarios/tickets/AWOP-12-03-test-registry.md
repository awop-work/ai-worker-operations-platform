# AWOP-12-03: AC Test Registryと自動・手動分類

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：3人日
- 対応要件：[12](../../../requirements/12-acceptance-scenarios.md) AC-01〜AC-22
- 対応AC：AC-01〜AC-22
- 依存：AWOP-12-01、ADR 0007

## 目的

受け入れシナリオごとの実行方法、合格条件、Evidenceを一つのRegistryで管理する。

## 対象

- [ ] 自動、実macOS、手動確認の分類を付ける
- [ ] PASS、FAIL、ERROR、未実行の扱いを記録する
- [ ] Test Data、前提、Cleanup、再試験条件を記載する

## 対象外

- 未実行を合格とみなす例外
- 独自Test Runnerの開発

## 受け入れ条件

- [ ] 各ACの実行入口が一意に分かる
- [ ] 判定不能と未実行をPASSへ昇格させない
- [ ] 失敗時の再試験範囲を特定できる

## 検証

- [ ] Registry Schema確認
- [ ] AC Coverage確認

## 実装メモ

既存Test Runnerの分類と追跡表を使う。登録のためだけのTest Frameworkは作らない。既存`TRACEABILITY.md`の24 canonical Test Case IDを唯一のRegistry Identityとし、`Execution Class`、`Execution Entry`、`Pass Criteria`、`Test Data`、`Preconditions`、`Cleanup`、`Retest Scope`、`Failure Impact`、`Result`を追加する。`NOT_RUN`、`ERROR`、`FAIL`、Evidence欠落はPASSへ昇格させず、AC-01の2 Entryは両方の受入を要求する。基準は[ADR 0007](../../../docs/adr/0007-w5-access-pairing-acceptance-baselines.md)に記録する。
