# AWOP-09-19-C17: Projectメンバー・Role・招待管理画面

- 状態：DONE
- 優先度：P1
- 見積もり：4人日
- 対応要件：[02](../../../requirements/02-project-access.md) 4.2〜4.3、[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 親：AWOP-09-19
- 依存：AWOP-09-19-C16、AWOP-09-19-C9-R1
- 所有Repository：`awop-web`

## Dispatch準備

C16のProject Admin向けMembership／Invite一覧APIとC9-R1のProject Settings Repository Panel変更を先行させ、Settings内の共通Component／CSS編集競合を避ける。既存Role GET／PATCH、Invite POST／GET／DELETE APIを使う。

## 目的

Project Adminがメンバー、Role／Permission、InviteをProject設定から確認・管理できるようにする。

## Write Scope

- `src/app/project-settings/project-settings.tsx`
- `src/app/project-settings/project-settings-api.ts`
- `src/app/project-settings/project-settings-logic.ts`
- `src/app/project-settings/project-settings.module.css`
- `tests/project-settings/`

## 対象

- [x] Project参加者一覧と各Membership Roleを表示し、既存APIでRole変更する
- [x] Admin／Member／ViewerのProject Operation Permission Matrixを表示し、Role／Permission管理権限があるAdminだけ更新できる
- [x] Inviteの発行、Pending一覧、失効前確認、取消、Status／期限／Role表示を実装する
- [x] Member／ViewerのDenied表示、更新Conflict、通信失敗、Retryを実装する

## 対象外

- [ ] Project Settings外のGlobal User／Role／Permission管理
- [ ] 招待先への手動メール送信、秘密Token／Confirmation Codeの表示
- [ ] 機械間Runner設定、未定義Role、権限契約変更

## 受け入れ条件

- [x] Project Adminは参加者のRoleを変更でき、最後のAdmin保護やVersion ConflictはServer結果どおりに表示する
- [x] Role／PermissionはProjectごとに表示され、権限のない利用者は変更操作を実行できない
- [x] Invite発行／取消後は一覧を再取得し、成功前に状態を確定表示しない
- [x] 他Project情報、招待Token、Confirmation Codeを画面／URL／Logへ表示しない
- [x] 1440px／768px／390px、Keyboard、Denied／Empty／Errorを確認する
- [x] Render／Interaction Test、Typecheck、Lint、Build、`git diff --check`が通る

## 検証

- [x] Project Settings API／Logic／Render／Interaction Test
- [x] Admin／Member／ViewerのMutation可否とConflict／Retryを確認する
- [x] Typecheck、Lint、Build、`git diff --check`

## 実装メモ

標準Role名は「管理者」「メンバー」「閲覧者」とする。Role変更、Role Operation Permission変更、Invite発行・取消は既存Server APIに委ねる。

## Coordinator Review

- attempt-01は`completed`報告を収集したが、7ファイルの変更差分を示すCommit SHAがなく、CoordinatorがRuntime Root外で確認できるAWOP-09-19 Group Branchにも実装が見つからなかったため、受け入れていない。報告されたRender Test／Typecheck／Lint／Buildの結果だけではAC全体の証拠にならない。
- attempt-01ではPreview Browser Smokeが未実施。1440px／768px／390px、Admin／Member／Viewer、Keyboard、Denied／Empty／Error／Retryの実表示確認も未提示。
- 変更要求後のattempt-02では、既存7ファイルの差分を保持してReview可能なCommitまたはRuntime Root外のPatch Artifactを用意し、実画面Evidenceを追加する。レビュー対象は本TicketのWrite Scopeに限る。
- attempt-02はCommit `69c52057533f68aa77c00f47cf705dcf3e2a43eb`で、16変更PathはC17 Write Scope内。Typecheck、Test TypeScript compile、対象ESLint、18 focused test、`npm test`、Build、`git show --check`、Evidence JSON validationは成功と報告された。ChromeでProject Settingsを実表示し、Adminを1440／768／390px、Member／Viewerを390pxで確認。Document widthは各viewport以下で、390／768pxの横スクロールはRole Matrix内部だけ。Member／ViewerはDenied表示と操作無効を確認した。AdminのPending Inviteで取消確認を開くと元ボタンが消え、実DOM focusが`BODY`へ移ることを確認したためKeyboard ACは未達。確認を開いた際にfocusを確認領域へ移し、「戻る」で元の取消操作へ戻す実DOM挙動を追加し、ブラウザで再確認する。
- attempt-03はcompletedとして回収。報告はC17の3 Path変更、Typecheck／Test compile／対象ESLint／19 focused test／Build／`git diff --check`成功を示す。C17 fixは確認UIを開くと確認領域へFocusし、「戻る」で取消操作へ戻す実DOM検査を追加したとのこと。ただしReportにCommit SHAがなく、Runtime Root外のWeb Group Branchで確認できる最新CommitはC15の`e11ca4b`であり、attempt-03差分をCoordinatorがレビューできない。C17 ScopeだけをcommitまたはRuntime Root外にPatchとして出し、SHA／base／headと正確な変更Pathを示して再確認する。
- attempt-04はcompletedとして回収。Commit `f1894b292a04b29741f08e71a89ece51782827a8`は、C17実装Commit `69c52057533f68aa77c00f47cf705dcf3e2a43eb`およびC15のFocus修正の後続にあり、変更Pathは本TicketのProject Settings CSS／Component／Render Testの3件。Admin確認領域へFocusを移し、「戻る」で取消Triggerへ復元する処理と回帰Testを確認した。Typecheck、Test compile、対象ESLint、Project Settings 19 Test、Build、`git show --check HEAD`はすべて成功。先行Reviewで記録済みの1440px／768px／390px表示、Admin／Member／Viewer、Denied／Empty／Error／Retry確認と合わせて全受入条件を満たすためCoordinatorが受け入れた。
