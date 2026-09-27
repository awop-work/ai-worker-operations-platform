# AWOP-09-19: 利用画面レビューのFollow-up

- 状態：DONE
- 優先度：P1
- 見積もり：126人日（親Ticket。C12 UI網羅監査後の実装TicketとC22〜C28、C11-D1-R2を含む）
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2、[04](../../../requirements/04-workflow.md) 7.3
- 依存：AWOP-09-18
- 所有Repository：`awop-web`、`awop-control-plane`、`awop-runner`、`awop-protocol`（各子Ticketの所有範囲）

## 目的

利用者の2026-09-25レビューに沿い、利用者メニュー、概要、Task、承認、Project設定の用語・情報量・操作を見直し、複数状態を実画面で確認できるPreviewを整える。追加要望として、仕様がWeb提供を求める実装済み機能のうちUIに出ていないものを監査し、すべての不足を子Ticketへ分解して実装する。

## 対象

- [x] Project切り替えポップアップを画面内で表示し、サイドバーと利用者領域の冗長な見出しを除く
- [x] 概要は自分の担当Taskを優先し、RunnerとMapの表示位置・用語を整理する
- [x] Taskの概要、状態別詳細、コメントを初見でも読める用語にし、複数状態のPreviewを用意する
- [x] 承認の判断・差し戻し・担当変更を分かりやすくし、複数承認の切り替えを確認する
- [x] Project設定の状態、Role、Git設定操作、Runnerの本人向け導線を整理する
- [x] 仕様上Webで提供する実装済み利用機能と画面を全件照合し、不足を子Ticketで実装する。機械間APIや要件上UI対象外の情報は画面へ出さない
- [x] C12で抽出したRequest、Invite、メンバー管理、Baseline Map、Map表示、Workflow Graphの不足を子Ticketで実装・受け入れる
- [x] Chromeで発見したC1／C3の受入済み表示要件をAWOP-09-19 Group Branchへ反映する

## 対象外

- 配布形式をDMGへ変更すること。確定済みB-06の初期配布物は署名・公証済みVersion付きZIP
- 認可の緩和、Project外情報の表示、未検証配布物の有効化、架空の本番データ
- 承認判断をAIが無確認で送信すること

## 受け入れ条件

- [x] 1440px／768px／390pxでProject切り替えと利用者メニューが切れず、Keyboard／Focus／Escapeと画面遷移が機能する
- [x] 概要は本人担当Taskを正確に表示し、Project全体Taskへの導線を保つ
- [x] Taskと承認に内容あり・待機・失敗・複数件のPreviewがあり、用語と主要操作を確認できる
- [x] Git設定・承認変更はServerの権限とVersionを守り、失敗・競合・再試行が確認できる
- [x] Runnerの本人情報だけを適切な場所に表示し、配布の安全条件はUIの簡素化後もServer側で維持する
- [x] 子Ticketの受入と統合SnapshotのTest／Typecheck／Lint／Build、Chrome実画面、構造レビューを通す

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
- C9-R1：GitHub Repository連携画面Preview
- C10：Task個別の概要保存
- C11：Project自動化設定とFinalizer実行経路の接続
- C11-D1-R2：受入済みRunner Finalizer成果のGroup Branch実体化
- C12：実装済み利用機能のUI網羅監査
- C13：Request作成と自分の非公開Request一覧
- C14：Invite確認コード送信Browser API
- C15：Invite受諾・拒否画面
- C16：Projectメンバー・招待一覧Browser API
- C17：Projectメンバー・Role・招待管理画面
- C18：Baseline初期解析とDraft Browser API
- C19：Repository Map／Impact Map読取Browser API
- C20：Baseline Map・Repository Map・Impact Map画面
- C21：Task Workflow Graph画面
- C22：受入済みナビゲーション・画面文言の統合Branch反映
- C23：Project初期解析のTask相関を解消する
- C24：初期解析DraftのTaskなし確定とEvidence保存
- C25：初期解析のRunner配送Protocol契約
- C26：初期解析のRunner受領と冪等実行
- C27：初期解析のControl Plane本番配送
- C28：Control Plane標準Build Gateの復旧

## Group Branch

Canonical GroupはAWOP-09-19。仕様・WebのIntegration targetは`coordination/awop-09-18-workspace-redesign`、Control Planeは`coordination/awop-09-15-current-user-area`、Protocolは`main`、Runnerは`codex/runner-architecture`。Group Branchは5 Repositoryとも`coordination/awop-09-19-ui-review-followup`。開始Baseは仕様`c97260312efe858dbbb56c945c3eb6a2d0ea6bf4`、Web`bef664f7ed95cc3d418ec0531dbcceb269cf6f65`、Control Plane`a02d5faae0597fa7cfb1d22c73fd2fbcc937b093`、Protocol`d4ba57f64e0d057e99c746a0b7748aa3050a6fb6`、Runner`16e025f877c4f11c12aa864db0ce925fe8289d50`。

## Coordinator Acceptance

- 子Ticketの実装・個別受入は全件DONE。最終HeadはWeb `2e75372c40a8bf4bb4aa3f76c8183a15fdad1d8d`、Control Plane `5c0fac5198c4d1af88d1b20a63c6e10c95c2ab92`、Runner `d504025f930dc0f2d39140602061ed5107a9fc8d`、Protocol `651408ca9fe36cf158be96b40db8e14d7984f318`。四Repositoryの開始Baseから各Headまで`git diff --check`が成功した。
- Webは全ネストTest 174/174、Typecheck・Lint・Buildが成功。Chrome 1440px／768px／390pxでProject切り替え、利用者メニュー、Task／承認／Map、Keyboard／Focus／Escapeを子Ticket受入時に確認した。最後のWeb Head以降に画面Sourceの変更はない。利用者指示によりVoiceOver実確認は不要。
- Control Planeはcleanな最終Headで標準`npm run check`がexit 0。regular Test 1285 pass／0 fail／106 DB Gate skip、Architecture・Lint・Typecheck・Webpack Production BuildとRoute生成が成功した。必須DB境界は各子Ticketの専用`awop_test` Gateで別途確認済み。Runner最終HeadはTypecheck、対象37件、Unit 324件、Integration 41件、Build成功。Protocolは子Ticketの契約Testで受入済み。
- Wave構造レビューで見つけたRunner Finalizer成果のGroup Branch欠落はC11-D1-R2で修正し、Production HostからSession・Journal・配送までの呼出元と専用TestのGit tree実体を確認した。Control PlaneのTurbopack Build障害はC28のBuild script限定差分で解消した。最終Snapshotに新たなFollow-upを要する構造上の欠落は見つからなかった。
