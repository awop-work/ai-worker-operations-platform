# AWOP-09-19-C15: Invite受諾・拒否画面

- 状態：DONE
- 優先度：P1
- 見積もり：4人日
- 対応要件：[02](../../../requirements/02-project-access.md) 4.2
- 親：AWOP-09-19
- 依存：AWOP-09-19-C14
- 所有Repository：`awop-web`

## Dispatch準備

C14の確認コード送信Browser APIを先行させる。C12で確認済みのToken GETはProject情報を返さず、Accept／Decline Routeは既存。専用DB・外部接続は不要。Web Group Branchは`coordination/awop-09-19-ui-review-followup`。

## 目的

招待先ユーザーがOAuthログイン後にメール確認コードを入力し、Inviteを受諾または拒否できる画面を提供する。

## Write Scope

- `src/app/invites/[token]/page.tsx`
- `src/app/invite-acceptance/`
- `tests/invite-acceptance/`

## 対象

- [x] Inviteの有効状態確認、確認コード送信／再送、コード入力、受諾、拒否を一画面の状態遷移で提供する
- [x] OAuth未認証から既存Loginへ誘導し、認証後に安全にInviteへ戻す
- [x] Expired／Invalid／Already Used／送信失敗／Code誤り／再送制限の状態と復帰方法を示す

## 対象外

- [ ] Project名、Repository、Task、参加者、招待者の表示（Project参加前）
- [ ] Invite／確認コードの発行規則、Mail Providerの変更
- [ ] Project Role／Permissionの変更

## 受け入れ条件

- [x] 参加完了まではAccept／Decline以外の操作を見せず、Project名やProject内情報を一切表示しない
- [x] 正しいConfirmation Codeで受諾後にだけ参加完了を示し、本人メニューから参加Projectへ移動できる
- [x] Declineは確認後に実行され、受諾／拒否済み、期限切れ、無効URLを誤って成功扱いしない
- [x] Code入力はPassword Manager等へ保存されず、再送／試行の制限表示がServer結果と一致する
- [x] 390px、Keyboard、Screen Readerの主要状態とRetry／Error状態を確認する
- [x] Interaction Test、Typecheck、Lint、Build、`git diff --check`が通る

## 検証

- [x] Invitation API Client／State Machine／主要画面Interaction Test
- [x] Project情報の非開示、未認証、Code誤り、期限切れ、再送失敗を確認する
- [x] Typecheck、Lint、Build、`git diff --check`

## 実装メモ

TokenはRouteからServerへ渡すためだけに扱い、Page HTML、Analytics、Logへ複製しない。成功後ResponseからProject IDを推定しない。

## Coordinator Review

- attempt-01はpartialとして収集。8 Write Scope Pathで画面、API client、状態遷移、11 focused test、Typecheck、Lint、Build、`git diff --check`の成功を確認した。Reportに390px／Keyboard／Screen Readerの受入Evidenceがなく、Accept Routeの汎用404をCode誤りへ分類するとExpired／Invalid／Already Usedも再入力可能に見えるため、Invite状態を再取得して終端状態とCode誤りを区別するようrequest-changes。C14の送信契約とProject情報非開示は維持し、Group Branch上のcommit SHAを含めてattempt-02をDispatchした。
- attempt-02はcommit `83218d98c30b52dcbaea1dffa27b521f1218c3c0`のC15 Write Scope 8 Pathで、16 focused test、Typecheck、Lint、Build、`git diff --check`の成功と、Invalid URL時にProject情報／Accept・Decline操作を出さないAX／DOM確認を報告した。390pxの実表示とKeyboard／Screen Reader主要Flowは未確認のままのため受入しなかった。
- attempt-03はpartial。差分は`tests/invite-acceptance/render.integration.test.ts`のみで、Escape、Tab／Shift+Tab循環、終端live regionを加え、19 focused test、C15 TypeScript、対象Lint、390px静的監査、`git diff --check`が成功。CoordinatorはAttempt-02の画面をChromeの390×1080で確認し、Project情報の非表示と`scrollWidth === clientWidth === 390`を確認した。辞退確認ダイアログのTab／Shift+Tabは2操作間で循環し、Escapeは閉じるが、実DOMの`document.activeElement`は起点の「招待を辞退する」ではなく`BODY`となるためFocus復帰ACは未達。差分はcommitされず、共有Git metadata read-onlyを報告。Project Settingsに起因するBuild／全体Typecheck失敗はC15外。Webの別Ticket進行中はDispatchを待ち、作業領域解放後にC15実装でFocus復帰を修正し、差分をC15 Scopeだけでcommitして390px実画面で再確認する。
- attempt-04はC17 attempt-02のWork完了後、Worker 2へ新規Dispatch。実DOMのEscape後Focus復帰を起点ボタンで確認し、既存C15 Scopeの変更と一緒にGroup Branchでcommitする。390pxのInvite画面で情報非開示、Keyboard／Retry／Error表示を実画面で再確認する。
- attempt-04はpartial。Workerがcommitした変更は`tests/invite-acceptance/render.integration.test.ts`のみで、19 focused test、Typecheck、Lint、Build、`git diff --check`、390pxの実画面幅／AX確認は成功したが、Escape後の実DOM focusは引き続き`BODY`で受入条件を満たさない。focusを復帰するC15本体変更と実DOMでの回帰確認が必要なため、attempt-05で修正を依頼する。
- attempt-05はblockedとして回収。Commit `e11ca4b`で`InviteAcceptance.tsx`にFocus復帰修正を追加し、Typecheck、19 focused test、対象Lint、Build、`git diff --check`は成功したが、WorkerのChrome確認が完了できなかった。Coordinatorは390pxの実表示で画面幅390px／文書幅390pxとProject情報の非表示を再確認し、辞退確認からEscapeで閉じた後に`document.activeElement.id === "invite-decline-button"`となることを実Chromeで確認した。
- attempt-06はcompletedとして収集。変更なしでcommit `e11ca4b`、19 focused test、Typecheck、Lint、Build、`git diff --check`を再確認し、CoordinatorのライブChrome確認Evidenceを照合したためDONEへ受け入れた。
