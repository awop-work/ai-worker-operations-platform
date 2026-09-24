# AWOP-09-18: 利用画面の構成を含む再設計

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：23人日（追加要望・親Ticket）
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2
- 設計方向：[Workspace Redesign](../../../docs/design/awop-09-18-workspace-redesign.md)
- 依存：AWOP-09-17、AWOP-09-16-R3、AWOP-09-14-C2
- 所有Repository：`awop-web`

## 目的

利用者が次に判断・実行すべきことをすぐ見つけられるよう、AWOPの主要画面の情報構成と視覚言語を一体で再設計する。

## 対象

- [ ] 共通Shell、概要、Task Board／Detail、承認、Request、設定、Project入口を新しい構成へ置き換える
- [ ] 内容あり・空・待機・失敗などの実状態とDesktop／Tablet／390pxを通して一貫した操作体験にする

## 対象外

- API、認可、永続化、Task状態、判断規則、Route、Project切り替えの実動作の変更
- 架空のKPI・進捗率、外部Font／画像、新規UI／Animation Packageの導入
- 独立したProject一覧の復活、必須の情報・操作の削除

## 受け入れ条件

- [ ] 既存の均等なカード・細い罫線中心の配置から、主要な判断・実行を先に読める構成へ変わっている
- [ ] 概要、Task、承認、Request、設定を相互に移動でき、各画面の主要操作と状態・理由を見失わない
- [ ] 実データの全情報、権限・状態に応じた表示、コメント、エラーと再試行を保持する
- [ ] 1440px、768px、390pxと内容あり／空状態で、横溢れ、読みにくい折返し、操作不能がない
- [ ] Keyboard／Focus、Semantic HTML、Reduced Motion、Contrast、Touch対象の品質を確認する
- [ ] 対象Test、Typecheck、Lint、BuildとCoordinatorのChrome実画面確認、統合Snapshotの構造レビューを通す

## 子TicketとWave

- C0：共通Shell・Design Token（4人日）。最初に受入する。
- C1：概要とTask Board（5人日）。C0に依存。
- C2：Task Detailとコメント（5人日）。C1に依存し、同じModuleを順に所有する。
- C3：承認とRequest（5人日）。C0に依存し、C1と非重複Scope。
- C4：設定とProject入口（4人日）。C0に依存し、C1／C3と非重複Scope。

## Group Branch

Canonical GroupはAWOP-09-18。Integration targetは仕様・Webとも`coordination/awop-09-17-ui-refinement`。Group Branchは両Repositoryで`coordination/awop-09-18-workspace-redesign`。開始Baseは仕様`c313a40`、Web`c2c40ac`。Groupの最終受入は全子Ticketと統合画面確認後に行う。
