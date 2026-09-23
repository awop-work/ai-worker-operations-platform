# AWOP-09-12-R2: DashboardとProject Navigationの余白・柔らかさ調整

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：2人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2
- 親チケット：AWOP-09-12
- 依存：AWOP-09-12-C0〜C3、R1の受入済みWeb成果
- 所有Repository：`awop-web`

## Write Scope

- `src/app/globals.css`
- `src/app/project-dashboard/project-dashboard.module.css`

## 目的

現在のDashboardプレビューにある要素ブロックの左右余白不足と硬い印象を、既存の情報階層を保ったまま改善する。

## 対象

- [ ] Dashboardの判断待ち、現在の作業、Runner／Mapの各ブロックで、見出し・行・操作が外枠や画面端に貼り付かない内側余白を設ける。Desktopと小画面で余白量を調整し、一覧密度は維持する
- [ ] Project NavigationとDashboardの角、面、境界線、文字の強弱を控えめに柔らかくする。状態色・優先順位・Focusは弱めない
- [ ] 共有Tokenを変更する場合は、Project一覧・Task詳細など既存画面にも意図しない崩れがないことを確認する

## 対象外

- Component構造、Route、Data項目、認可、業務判定、API、状態遷移の変更
- 新しいDesign System／Package／外部Font、装飾目的の大きなShadowやCardの多重化
- Prototypeの疑似DataやPreview専用UIの製品Sourceへの導入
- Control Plane／Runner／Protocolの変更

## 受け入れ条件

- [ ] 1440pxのDashboardで主要ブロックの見出し・一覧行・操作に十分な左右の内側余白があり、枠線へ文字が密着しない。390pxでも画面端・ブロック端へ貼り付かず、横溢れがない
- [ ] 全体が柔らかく見えても、判断待ち→現在の作業→システムの順、Task詳細導線、状態・disabled・Error・Emptyの識別、本文と操作のContrastを維持する
- [ ] Project Navigationの選択中／Hover／Focus、Keyboard操作、reduced-motionと長いProject名・Task名が現状より劣化しない
- [ ] 変更はCSSに限定し、same-origin `/api/*`、認可・Role別表示、既存Read Modelの項目を変えない

## 検証

- [ ] `npm run typecheck`、対象Lint、Dashboard／Navigationの対象Test、`npm run build`、`git diff --check`
- [ ] 実Componentと実CSSを使い、1440px／正確な390pxで通常・長文・状態別の代表描画を確認する。Project一覧またはTask詳細も共有Tokenの回帰確認に含める
- [ ] Coordinatorが更新後のローカル読み取り専用プレビューを確認し、現在の表示と横並びで視覚受入する

## Coordinator開始記録（2026-09-24）

利用者がR1のローカルプレビューを確認し、要素ブロックの横方向の余白不足と全体の硬さを指摘した。現行DashboardではTask BoardとRunner等の見出しがブロック境界と同じX位置にあり、3pxの角と多数の線で固く見える。これは新機能要求ではなく、既存のConsole v7情報階層を保った視覚Refinementとする。

Group BranchはSpec／Webの既存`coordination/awop-09-12-console-v7`、Integration targetは各Repositoryの`main`。Web WorktreeのR1成果はCommit済みでClean。依存済みのC0〜C3／R1はすべて`DONE`で、追加のDecision・外部Service・DB Gateはない。CSSのみのWrite Scopeは他の実行中Ticketと重複しない。Coordinatorが正式Ticket状態と視覚受入を管理する。
