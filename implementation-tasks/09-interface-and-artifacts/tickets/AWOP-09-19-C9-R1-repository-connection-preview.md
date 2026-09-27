# AWOP-09-19-C9-R1: Project設定のGitHub Repository連携画面Preview

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.2、15.3
- 親：AWOP-09-19
- 関連：AWOP-09-19-C9
- 依存：AWOP-09-19-C5、AWOP-09-19-C9
- 所有Repository：`awop-web`

## Dispatch準備

依存するC5とC9は`DONE`。WebのGroup Branchは`coordination/awop-09-19-ui-review-followup`で、Project設定のRepository Panelと表示TestにScopeを限定する。専用DB・GitHub接続・外部データ送信は不要。初回Dispatch時点では他のActive Web attemptがなく、`none`／`web`でWorker-1 attempt-01へ割当済み。

## 目的

利用者がProject設定からGitHub Repository連携の画面イメージを確認できるようにする。

## Write Scope

- `src/app/project-settings/project-settings.tsx`
- `src/app/project-settings/project-settings.module.css`
- `tests/project-settings/render.integration.test.ts`

## 対象

- Repository未設定または取得できない状態でも、Project設定のRepository Panelに連携画面を開く入口を表示する
- 入口からKeyboardで開閉できるDialogを表示し、GitHubアカウント、Repository、基準Branchを選ぶ画面イメージを示す
- サンプルのアカウント・Repository・Branchはサンプル表示と分かるようにし、選択可能な画面要素と未実装の確定操作を区別する
- 画面幅1440px／768px／390pxでDialog内の内容、Keyboard Focus、Escape、閉じた後のFocus復帰を確認する

## 対象外

- GitHub OAuth、Repository一覧取得、Repository登録・更新・削除、API／DB変更、Credential保存、外部通信
- 実在するRepositoryとしてのSample表示、登録成功状態の表示
- Project role／permission契約の変更

## 受け入れ条件

- [x] Repositoryが未設定または取得不能でも、設定画面から連携画面イメージを開ける
- [x] Dialogにアカウント、Repository、基準Branchを示し、サンプル値を実データと誤認しない
- [x] GitHubへ接続・保存する通信は発生せず、未実装であることを示す。連携済み状態へ変化しない
- [x] DialogはKeyboard操作とFocus移動に対応し、1440px／768px／390pxで画面内に収まる
- [x] Render／Interaction Test、Typecheck、Lint、Build、`git diff --check`が通る

## 検証

- [x] Project設定のRender／Dialog Interaction Test
- [x] `npm run typecheck`、`npm run lint`、`npm run build`、`git diff --check`
- [x] CoordinatorによるChrome実画面確認

## 実装メモ

既存のProject設定PanelとDesign Systemを再利用する。確認結果が実際のGitHub接続と誤解されないよう、Previewの表示と通信なしをDialog内で説明する。

## Coordinator Review

- attempt-01差分とWorker検証を確認。Previewはサンプル表示のみで保存・接続APIを呼ばず、実装Test／Typecheck／Lint／Buildは成功。
- Chrome実画面：1440×900と390×844ではDialogがViewport内に収まる。Keyboard Tab循環、Escapeで閉じる動作、TriggerへのFocus復帰は確認済み。
- Chrome実画面：768×1024ではDialogがViewport中央に640pxで配置され、固定Project Sidebarの後ろへ左側が隠れる。Dialogの主要選択欄の一部が見えず、AC「画面内に収まる」は未達。Sidebarと重ならない配置へ修正し、同じ実画面確認を再実施する。
- 768px失敗を受入条件へ反映し、Workerの次attemptで修正する。TicketはIN_PROGRESSのまま維持。
- attempt-02の3 Path差分を確認。サンプル選択のみで接続・保存APIを呼ばず、確定Buttonはdisabled。Render Test 6件、Test 11件、Typecheck、Lint、Build、`git diff --check`の成功をWorker Reportで確認。
- Coordinator Chrome実画面：1440×900ではDialog bounds x=532.5〜1172.5、y=174.2〜725.8。768×1024ではx=310.7〜722.3、y=230.8〜793.2で固定Sidebarの右端280pxと重ならず、選択欄もViewport内。390×844ではx=15.6〜359.4、y=80.9〜763.1で全項目がViewport内、Documentの横幅も390px以下。
- Keyboard操作を実機確認。Open時にClose ButtonへFocus、Shift+Tabで末尾Buttonへ循環しTabで先頭へ戻る。Escapeで閉じ、TriggerへFocusが戻る。各幅の目視・bounds確認と合わせて全ACを満たす。
- attempt-02のWorker outcomeはpartialだが、未実施だった実画面確認をCoordinatorが完了し全ACを満たした。Toolingはpartial outcomeを直接acceptできないため、差分を変えずcompleted outcomeを記録するretryを行う。
