# AWOP-12-03: AC Test Registryと自動・手動分類

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[12](../../../requirements/12-acceptance-scenarios.md) AC-01〜AC-22
- 対応AC：AC-01〜AC-22
- 依存：AWOP-12-01、ADR 0007

## 目的

受け入れシナリオごとの実行方法、合格条件、Evidenceを一つのRegistryで管理する。

## 対象

- [x] 自動、実macOS、手動確認の分類を付ける
- [x] PASS、FAIL、ERROR、未実行の扱いを記録する
- [x] Test Data、前提、Cleanup、再試験条件を記載する

## 対象外

- 未実行を合格とみなす例外
- 独自Test Runnerの開発

## 受け入れ条件

- [x] 各ACの実行入口が一意に分かる
- [x] 判定不能と未実行をPASSへ昇格させない
- [x] 失敗時の再試験範囲を特定できる

## 検証

- [x] Registry Schema確認
- [x] AC Coverage確認

## 実装メモ

既存Test Runnerの分類と追跡表を使う。登録のためだけのTest Frameworkは作らない。既存`TRACEABILITY.md`の24 canonical Test Case IDを唯一のRegistry Identityとし、`Execution Class`、`Execution Entry`、`Pass Criteria`、`Test Data`、`Preconditions`、`Cleanup`、`Retest Scope`、`Failure Impact`、`Result`を追加する。`NOT_RUN`、`ERROR`、`FAIL`、Evidence欠落はPASSへ昇格させず、AC-01の2 Entryは両方の受入を要求する。基準は[ADR 0007](../../../decisions/0007-w5-access-pairing-acceptance-baselines.md)に記録する。

## Coordinator受入記録（2026-08-29）

- 判定：DONE
- 対象：AWOP-12-03固有のAC Test Registry／Checker実装。
- 確認：24 canonical Test Case ID、23 target、AC-01の2 Entry、各Entryの一意なExecution Entry、AUTOMATED／REAL_MACOS／MANUAL分類、`NOT_RUN`／`PASS`／Evidence／Cleanup／Retestのfail-closed規則、AC Coverageを確認した。
- Validation：`NODENV_VERSION=24.14.0 nodenv exec node --test dist/repository-maintenance/tests/unit/decision-checkers-registry.test.js` は13 tests、13 passed、0 failed。`NODENV_VERSION=24.14.0 nodenv exec npm run typecheck` は成功し、Lintは既存警告3件のみ。`git diff --check`、`git diff --cached --check`、`git ls-files -u`も成功した。なお、全体の`npm run check`は286 tests、233 passed、1 failed、52 skippedで、既存のP0工数集計不整合による`Wave quality follow-up exemptions preserve approved effort totals`が失敗した。`check:traceability`／`check:decisions`も現行mainのP0集計・Decision Mapping不整合で失敗しており、12-03 Registryテストの失敗ではない。
- 境界：24 Registry Entryの製品横断Acceptance実行は未実施で、`TRACEABILITY.md`の`NOT_RUN/PLANNED/NOT_ACCEPTED`を維持する。これはAWOP-12-03 Ticket受入の未達ではなく、後続Release受入の対象である。
- 既存警告：package-lockのFile Size警告、既存Lint警告3件、Edge Runtime警告は残るが、Checkの失敗ではない。
