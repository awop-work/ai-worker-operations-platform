# AWOP-09-19: 利用画面レビューのFollow-up

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：46人日（親Ticket。子Ticketへ分割）
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2、[04](../../../requirements/04-workflow.md) 7.3
- 依存：AWOP-09-18
- 所有Repository：`awop-web`、必要な表示契約と操作は`awop-control-plane`

## 目的

利用者の2026-09-25レビューに沿い、利用者メニュー、概要、Task、承認、Project設定の用語・情報量・操作を見直し、複数状態を実画面で確認できるPreviewを整える。

## 対象

- [ ] Project切り替えポップアップを画面内で表示し、サイドバーと利用者領域の冗長な見出しを除く
- [ ] 概要は自分の担当Taskを優先し、RunnerとMapの表示位置・用語を整理する
- [ ] Taskの概要、状態別詳細、コメントを初見でも読める用語にし、複数状態のPreviewを用意する
- [ ] 承認の判断・差し戻し・担当変更を分かりやすくし、複数承認の切り替えを確認する
- [ ] Project設定の状態、Role、Git設定操作、Runnerの本人向け導線を整理する

## 対象外

- 配布形式をDMGへ変更すること。確定済みB-06の初期配布物は署名・公証済みVersion付きZIP
- 認可の緩和、Project外情報の表示、未検証配布物の有効化、架空の本番データ
- 承認判断をAIが無確認で送信すること

## 受け入れ条件

- [ ] 1440px／768px／390pxでProject切り替えと利用者メニューが切れず、Keyboard／Focus／Escapeと画面遷移が機能する
- [ ] 概要は本人担当Taskを正確に表示し、Project全体Taskへの導線を保つ
- [ ] Taskと承認に内容あり・待機・失敗・複数件のPreviewがあり、用語と主要操作を確認できる
- [ ] Git設定・承認変更はServerの権限とVersionを守り、失敗・競合・再試行が確認できる
- [ ] Runnerの本人情報だけを適切な場所に表示し、配布の安全条件はUIの簡素化後もServer側で維持する
- [ ] 子Ticketの受入と統合SnapshotのTest／Typecheck／Lint／Build、Chrome実画面、構造レビューを通す

## 子Ticket

- C1：サイドバーとProject切り替えの表示修正
- C2：本人識別・Task概要の表示契約
- C3：概要とTask表示の見直し
- C4：差し戻し・担当変更のServer契約
- C5：Project自動化設定の保存API
- C6：複数状態Preview Fixture
- C7：承認の判断・担当変更UI
- C8：本人Runnerの表示契約
- C9：Project設定と本人メニュー
- C10：Task個別の概要保存
- C11：Project自動化設定とFinalizer実行経路の接続

## Group Branch

Canonical GroupはAWOP-09-19。仕様・WebのIntegration targetは`coordination/awop-09-18-workspace-redesign`、Control Planeは`coordination/awop-09-15-current-user-area`。Group Branchは3 Repositoryとも`coordination/awop-09-19-ui-review-followup`。開始Baseは仕様`c97260312efe858dbbb56c945c3eb6a2d0ea6bf4`、Web`bef664f7ed95cc3d418ec0531dbcceb269cf6f65`、Control Plane`a02d5faae0597fa7cfb1d22c73fd2fbcc937b093`。
