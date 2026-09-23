# AWOP-09-12-C1: Console v7 Dashboard／Task表示調整

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.3
- 親チケット：AWOP-09-12
- 依存：AWOP-09-12-C0
- 所有Repository：`awop-web`

## Write Scope

- `src/app/project-dashboard/project-dashboard.tsx`
- `src/app/project-dashboard/project-dashboard.module.css`
- `tests/project-dashboard/`

## 目的

既存Project一覧、Dashboard、Task詳細をv7の概要・タスク表示・詳細の情報階層へ調整する。

## 対象

- [ ] 既存のProject、Task、待機判断、Runner、Map、Artifact、Evidenceの情報を視認しやすい順序と密度で表示する
- [ ] 実Data由来の状態、更新時刻、操作可能性、次の手順を維持する
- [ ] 小画面・長い名称・空／失敗／待機状態を確認する

## 対象外

- v7の新規「タスクの関係」「実行環境」「リポジトリ」「履歴」画面
- `src/app/globals.css`、API／logic／DTO、Control Plane・Runner・Protocol変更

## 受け入れ条件

- [ ] 既存DashboardとTask詳細の主要情報・操作がv7の概要／タスク／詳細に沿った階層で読める
- [ ] 役割別の不可視性、WAITING／disabled理由、Error復帰、古い応答の排除を維持する
- [ ] Desktop／小画面で横溢れなくKeyboard／Focusが使える

## 検証

- [ ] Dashboard／Taskの対象render・状態Test、Typecheck、対象Lint
- [ ] Desktop／小画面・長文・Role別表示の描画確認
- [ ] `git diff --check`
