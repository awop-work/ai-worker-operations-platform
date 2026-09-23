# AWOP-09-12-R1: Console v7の既存画面NavigationとDashboard視覚是正

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2
- 親チケット：AWOP-09-12
- 依存：AWOP-09-12-C0〜C3の受入済みWeb成果
- 所有Repository：`awop-web`

## Write Scope

- `src/app/projects/[projectId]/layout.tsx`（新規可）
- `src/app/globals.css`
- `src/app/project-dashboard/project-dashboard.tsx`
- `src/app/project-dashboard/project-dashboard.module.css`
- `tests/project-dashboard/`
- `tests/console-navigation/`（新規可）

## 目的

既存Web画面でConsole v7の左Navigationと一覧中心の情報階層を実際に確認できるようにし、09-12の視覚受入不足を是正する。

## 対象

- [ ] Project選択後の既存Routeに、実在する画面だけを結ぶ共通Navigationと現在地表示を設ける。Project一覧・Dashboard・Task詳細・Human Gate・Request／承認・設定からの移動と戻り先を確認する
- [ ] DashboardのTaskと次の判断、Runner、Human Gateを、参照HTMLの概要／作業／システムの優先順位に沿う一覧密度へ調整する。既存Read Modelの項目・状態・操作を削らない
- [ ] 既存画面の実装ComponentとCSSを使った代表的な描画Evidenceを残し、Landingだけを示して全画面の視覚確認としない

## 対象外

- v7 Prototypeだけにある未実装画面・Route・API・疑似Data、外部Font／Runtimeの導入
- Control Plane／Runner／Protocol、認可・業務判定・DTO・通信契約の変更
- 実DBのSeedや本番Dataの作成、Production向けMock表示

## 受け入れ条件

- [ ] 既存Project画面で左Navigationと現在地が見え、未実装の行き先はリンクにしない。Keyboard／Focus／小画面でも主要画面へ移動できる
- [ ] Dashboardを参照HTMLと横並びで確認したとき、判断待ちと現在のTaskが先に読め、単なる大きなCardの縦積みにならない。Task詳細への導線と既存Data項目を維持する
- [ ] READY／WAITING／Error／Empty／disabledとRole別の可視性・解除手順は変更前と同等であり、same-origin `/api/*`と既存の認可境界を保つ
- [ ] 1440pxと390px、長い名称、Tab Focus、reduced-motionを実描画で確認し、横溢れ・重要操作の欠落がない

## 検証

- [ ] NavigationのRoute／現在地／未実装リンクなしの対象Test、Dashboard／Taskのrender・Role・状態Test
- [ ] Web Typecheck、対象Lint、Build、`git diff --check`
- [ ] 実装Componentと実CSSのDesktop／小画面描画を、参照HTMLと照合したEvidence

## Coordinator再確認

2026-09-24、09-12 Group BranchのLandingを案内したが、そこにはDashboardの変更が現れなかった。既存Dashboard／Task ComponentをFixture Dataと実CSSで描画すると、参照HTMLの左Navigationがなく、Dashboardは大きなCard中心だった。元の領域READMEは左Navigationと高密度な一覧をFollow-up対象として明記している。CSSファイルの配信自体は正常であり、このTicketは配信障害ではなく視覚Scopeと確認導線の不足を扱う。

Group Branchは既存の`coordination/awop-09-12-console-v7`、Integration targetはWeb `main`。追加の外部Service・Decision Gateはない。SpecのTicket状態はCoordinatorが管理する。
