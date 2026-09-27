# AWOP-09-19-C22: 受入済みナビゲーション・画面文言の統合Branch反映

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2
- 親：AWOP-09-19
- 依存：AWOP-09-19-C1、AWOP-09-19-C3、AWOP-09-19-C11-D3
- 所有Repository：`awop-web`

## 目的

C1／C3で受け入れたナビゲーションと画面文言をAWOP-09-19 Group Branchへ反映し、以降の利用画面レビューを実際の統合Snapshotで完了できるようにする。

## 背景

AWOP-09-19 Group BranchのC11-D3 PreviewをCoordinatorがChromeで確認したところ、DONEのC1／C3で受入済みの表示内容が現在のWeb統合Snapshotに反映されていなかった。画面上で「ワークスペース」「現在の利用者」「Task Board」「現在の作業」「7件のTask」「Baseline Map」「TASK CONTEXT」「Plain Text」、Task詳細で「Runner・Gate」「Map・Artifact・Evidence・Validation」が確認された。既存Ticketの受入結果を統合Branchへ反映し、以降のTicketレビューを実際の利用画面に対して行えるようにする。

## Write Scope

- `src/app/projects/[projectId]/layout.tsx`
- `src/app/current-user/CurrentUser.tsx`
- `src/app/current-user/CurrentUserMenu.tsx`
- `src/app/current-user/current-user-api.ts`
- `src/app/project-dashboard/`
- `src/app/task-comments/`
- `tests/console-navigation/`
- `tests/current-user/`
- `tests/project-dashboard/`
- `tests/task-comments/`

## 対象

- [x] Sidebarの「ワークスペース」と利用者表示の見出し「現在の利用者」を画面上から除く。利用者の識別とProject切り替え、アクセシビリティ名は保つ
- [x] Project概要の表示見出しを1つにし、Task数は数字だけで表示する
- [x] 概要Task Boardは認証済み本人の担当Taskだけを表示する。本人IDが未取得・失効・取得失敗のとき他人のTaskを表示しない
- [x] Project全体のRunner Panelを外し、`Baseline Map`を「現在の構成」とし、利用者向けの短い説明を加える
- [x] Task詳細でServerの概要と正確な空状態を表示し、`Runner・Gate`および`Map・Artifact・Evidence・Validation`を意味の分かる日本語見出し・説明へ置き換える。内部ID・状態・実データは維持する
- [x] コメント欄から`TASK CONTEXT`と`Plain Text`を除き、コメント見出しを1つにする。文字数と投稿状態は引き続き確認できる

## 対象外

- API／Server／DB／認可契約の変更
- Project全体Task一覧の認可・表示範囲変更
- 新しい機能、架空データ、Project切り替えやコメントの操作変更
- 画面外の内部ID、ログ、機械向け契約の変更

## 受け入れ条件

- [x] C1／C3の上記表示要件がAWOP-09-19 Group Branch上で確認でき、現在利用者とProjectの切り替え導線が使える
- [x] 本人IDなし／失敗時に他人のTaskが表示されず、本人Taskのみという境界がTestで確認できる。Project全体のTask一覧は維持する
- [x] 概要・Task詳細・コメントの内容あり／なし双方で意味と状態を誤認せず、横overflowなく表示する
- [x] 1440px、768px、390pxのChrome確認で指定表示・用語、Project切り替え、Keyboard／Focusを検証する

## 検証

- [x] 対象Render／Interaction Test、Typecheck、Lint、Build、`git diff --check`
- [x] Group Branchの親Commitと変更Pathを確認し、Write Scope外の差分を含めない
- [x] CoordinatorがChromeで1440px、768px、390pxの概要・Task詳細・コメントを確認する

## Coordinator Review

- C1、C3、C11-D3はDONEで依存を満たす。AWOP-09-19-C11-D3のChrome Previewを390pxで確認したところ、C1／C3の表示要件がGroup Branchに反映されていなかった。上記の画面文言と既存Ticketの振る舞いのみを対象とし、APIを含む別Repositoryへの変更はない。検証Profileは`none`。
- attempt-01はcompletedとして収集し、Write Scopeへ同Ticket内の利用者Menu Componentと本人API Pathを追加した。しかし canonical Web Group Branch `coordination/awop-09-19-ui-review-followup`はcommit `160df0c`のままで、Report記載の17 Pathを含むCommitがない。統合BranchでChrome確認できる差分がないため受入しない。Worker-2へ現在のGroup Branchへ変更をmaterializeしてCommitし、Commit SHAと変更Pathを再報告するよう依頼する。外部Pushは行わない。
- attempt-05はpartialとして収集し、commit `fcf7e19`の2 Pathを確認した。WorkerのTypecheck、Test、Lint、Buildは成功。Chrome 390pxではメニュー文字が読め、Project選択を展開でき、縦スクロール後にLogoutまで到達する。一方1440px／768pxでは`.current-user-menu-content`の`overflow-y:auto`が横方向も`auto`にし、Project chooserが親領域の外へ出て横スクロール／Clipになる（1440px content幅270px／scrollWidth 614px、chooser x=319に対してcontent右端x=311）。AC違反のため受入せず、縦方向の到達性を保って各幅でChooserを完全表示し、横Scrollをなくすようrequest-changesしてattempt-06をDispatchした。
- attempt-06はpartialとして収集し、commit `0a05463`で内側の横Scrollは解消。Chrome 1440px／768pxではProject chooserが本文の背後に描画され、中央のhit-testがTask heading「レビュー」へ当たり選択肢が見えない。Project見出しは白背景に`oklch(0.96 0.015 88)`で低コントラスト。390pxではLogoutがviewport下端から一部はみ出し、内側Scroll領域には余剰高さがなく、同領域からは到達できない。Ticket ACを満たさないため、ChooserのStacking／見出し色／モバイルMenuのLogout到達性をrequest-changesしattempt-07をDispatchした。
- attempt-07はpartialとして既に収集され、commit `f64f2189fa7dd2cf2197c5afc3d2fb255a3f15dc`の4 Pathを確認した。Workerのtypecheck、11件のTest、対象Render Test、Lint、Build、`git diff --check`は成功。preview checkは環境上起動できなかったと報告されたため、Coordinatorが同一CommitのPreviewをChromeで1440px／768px／390px確認した。全幅でChooserの前面表示とhit-test、見出しコントラスト、横overflowなし、390pxでLogoutまでの内側Scroll、Task詳細／コメント表示、Tab／Escape操作を確認した。`_collect`の再実行はTicketが既に`REVIEW`のため拒否された。AC上の実装欠陥は残っておらず、検証済みCommitを変更せず完了報告するようWorker-1へ依頼しattempt-08をDispatchした。
- attempt-08は`exec_error`として収集された。Codexが有効なStructured Resultを返す前に終了し、Reportの`changed_paths`は空だが実Worktreeに部分差分がないか確認できていない。差分を保全して調べ、追加変更なしで完了報告を再提出するようattempt-09を依頼する。
- attempt-09も`exec_error`として収集された。Reportはattempt-08と同じくCodexの非0終了、`changed_paths: []`で、実Worktree状態は未確認のまま。失敗原因の推測や破棄はせず、Worktree確認と検証済みCommitの結果再提出を同Ticketで再試行する。
- attempt-10も同じ`exec_error`として収集された。ReportはCodex非0終了、`changed_paths: []`で実Worktreeの状態を確認できなかった。C22の受入済みコードはGroup Branchのcommit `f64f218`にありCoordinatorの3幅Chrome確認も完了しているため、別ScopeのC13実装Branch反映をWorker-1へ割り当て、C22の完了報告はWorker-3へ再割当する。
- attempt-11はcompletedとして収集した。Worker-3はHEADとcommit `f64f2189fa7dd2cf2197c5afc3d2fb255a3f15dc`が一致することを確認し、C22に追加差分がないことを報告した。C22のmaterialization commit `18b1c55`から最終修正f64f218までの17変更PathはすべてWrite Scope内で、Chromeにより3幅の概要・Task・コメント、Project chooser、Keyboard操作、overflowを確認済み。本人Taskのみの境界は`tests/project-dashboard/logic.test.ts`で本人ID一致／IDなし双方が検証される。typecheck、11件のTest、対象Render Test、Lint、Build、`git diff --check`は通過している。実WorktreeにはC21所有のWorkflow Graph未コミット差分と他の既存変更が残るが、f64f218のC22 commit外であり、Worker-3が保持したことを確認した。C22の変更だけを受入する。
