# AWOP-05-10-R7-C2: WebのRunner登録コード画面

- 状態：DONE
- Group Branch：coordination/awop-runner-download-20261001
- 優先度：P1
- 対応要件：requirements/05-local-runner.md 8.1・8.2、今回の利用者依頼
- 見積もり：1.5人日
- 親：AWOP-05-10-R7
- 所有Repository：awop-web
- 依存：既存AWOP-05-02／05-10／05-11-PR3契約、R7親の固定API契約

## 目的

既存Runnerを導入の欄へ、本人向け登録コード発行を追加する。親の固定API契約でC1と並行可能。ログイン済み・CSRF付きの明示操作だけでCodeを発行し、Code・失効時刻・接続先を画面に表示する。Codeは期限切れ・画面を閉じると破棄し、storage／URL／Logへ保存しない。コマンド入力手順を必須とせず、Appの設定画面へServer URLとCodeを入力する案内にする。既存ダウンロードを保持し、正式配布はC3のVersion付きDMGへ接続する。導入案内はDMGを開いてAppをApplicationsへドラッグし起動する手順とする。URLをZIPへ固定しない。登録後に本人Runner情報を再取得できるようにする。取得状態と登録状態を混同しない。過剰なpoll・重複fetchを増やさない。実装未配置の503等を成功と表示しない。既存React／Next／TypeScript Skillとchoose-effective-testsを使い、少数の実際の操作・API境界を検証する。Runner menuの既存受入差分と別件のProject UI変更を保持する。

## Write Scope

- `src/app/current-user/CurrentUserMenu.tsx`
- `src/app/current-user/current-user-api.ts`
- `src/app/runner-settings/`
- `tests/current-user/`
- `tests/runner-settings/`

## 受け入れ条件

- [ ] 親の担当成果と固定契約を実装し、必要な正常・拒否動作が成立
- [ ] 必要最小限の対象Test／型検査／diff確認に成功し、未検証Gateを明示
- [ ] 既存受入成果と他者差分を保持し、Scope外変更がない

## 制約・Handoff

実行先は既存GroupのWorker Worktree。既存の未Commit差分はR6／02-12の受入済み成果であり、変更を巻き戻さない。Commit・正式Ticket／Summary変更・外部取得・Apple送信・利用者HOME／Stagingの変更は禁止。CoordinatorがReportと実差分を回収する。追加Write Scopeが必要なら理由と最小PathをReportする。親Ticketを読むこと。

## attempt 1回収後の限定修正

Code発行・表示と手動再取得の差分および局所14件成功Reportを確認した。ただし追加決定のDMG→Applications→AWOP Runner.app起動の案内がまだ画面にないため未受入。同じAPI/状態実装を作り直さず、Runner導入欄へこの手順を追記し、App名をAWOP Runner.appへ揃える。URLはmetadataのdownloadUrlをそのまま利用しDMG実配信はC3統合Gateとする。表示文言の最小確認とdiff検査で十分、成功済み全面検証を繰り返さない。
