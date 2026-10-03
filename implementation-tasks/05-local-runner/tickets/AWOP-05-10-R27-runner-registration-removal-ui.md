# AWOP-05-10-R27: Runner一覧に登録削除の操作を追加

- 状態：DONE
- 所有Repository：awop-web
- Environment Profile：none
- 依存：AWOP-05-10-R26（固定Contractで実装を先行し、統合受入はR26完了後）
- 優先度：P1
- 見積もり：2人日
- 対応要件：requirements/05-local-runner.md 8.2、利用者の依頼
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop

## 目的・対象

自分の名前メニューの「Runner」にある自分のRunner一覧へ「登録を削除」を追加する。Project共通のRunnerを対象にし、Projectの接続解除だけと混同しない。確認にはRunnerの表示名を示し、「このRunnerのAWOPへの接続を解除します。Mac内のアプリは削除されません。」と明示する。安全な初期操作はキャンセル。日本語の処理中／成功／失敗表示、削除中の二重操作防止、成功後の一覧更新・空表示、失敗後の再試行を実装する。生のエラー・ID・秘密値を文言へ露出させない。

R26の固定Contract：DELETE `/api/auth/me/runners/[runnerId]`（IDはencode）、成功204 bodyなし、失効済み同所有者204、未認証401、CSRF拒否403、不存在／他所有404、障害503。Cookie・既存CSRF headerと同じOriginのBrowserApiClient経路を使う。UIだけで成功を装わない。既存読込・ペースト／登録Code・導入手順は保持する。

## Write Scope

- `src/app/current-user/CurrentUserMenu.tsx`
- `src/app/current-user/current-user-api.ts`
- `src/browser/api-client.ts`（同一Origin Cookie／CSRFのDELETE・204 bodyなし対応）
- `tests/api-client.test.ts`（DELETE transport検証）
- `src/app/current-user/RunnerRegistrationRemoval.tsx`（分離が必要な場合のみ）
- `src/app/runner/setup/personal-runner-resource.ts`
- `src/app/runner/setup/RunnerSetupActions.tsx`（Runnerアプリの日本語操作名への文言同期のみ）
- `src/app/runner-settings/runner-settings.module.css`
- `tests/current-user/`
- `tests/runner-setup/interaction.integration.test.ts`（Api fixture型更新と日本語引用ラベルの期待文言同期だけ）
- `tests/preview/fixtures.ts`（Api fixture型更新と日本語引用ラベルの期待文言同期だけ）

## 対象外

Native、Server実装、Protocol、全画面のデザイン変更、他人のRunner操作、実ユーザー登録削除、Commit／Push／PR。

## 受け入れ条件

- [x] 名前メニューのRunner一覧に対象名付きの削除確認を表示し、取消ではAPIを呼ばない
- [x] 確認で固定APIとCSRFを呼び、処理中の重複操作を防ぎ、成功後の一覧・空表示を更新する
- [x] 401／403／404／503・network失敗を日本語で案内し、失敗時に対象を消さず再試行できる。keyboard／focus／screen reader操作が可能
- [x] 実interactionの関連Test・型検査・diff checkが成功し、R26受入後に実経路の結合をCoordinatorが確認する

## 開始Gate・検証

固定Contractによる先行実装。R26未完了中はMockでUI局所確認のみ、実APIは未検証とReportする。通常CheckoutのCurrentUserMenu既存変更をbaselineとして引き継ぐ（Coordinatorが入力Snapshotを用意）。他のdirty pathを上書きしない。React／Next.js／TypeScript／choose-effective-testsを適用し、構造文字列だけでなく実操作で検証する。

## 表記同期

R28でアプリの操作名が「インストールして接続」、入力欄が「接続先（Server URL）」「登録コード（Pairing code）」になる。導入手順の引用ラベルをこれに合わせる局所文言変更も含む。既存導入UIの構造は変更しない。

## attempt-01のHost復旧

利用者通知でHostのbegin失敗とnotification exit 1を確認。RuntimeはASSIGNEDのままでWorker実装差分なし。未開始attemptをerrorとして保持して割当だけを解放し、正式TicketはIN_PROGRESSのままretryする。Agent Sessionは再起動していない。Reportは捏造せず、Runtime archiveへ観測結果と割当Snapshotを保持した。

## attempt-03後の継続

BrowserApiClientのDELETE・204対応と関連TestをScopeへ追加。登録削除は既定Clientでも実経路に接続すること。引用ラベル3箇所のTest期待値更新もScopeへ追加した。実装／成功済み32件を保持し、追加transport境界と影響する導入手順Testだけを検証してcompletedで返す。実APIと実BrowserはCoordinatorが結合確認する。

## Coordinator統合時の既存差分保持

通常Webの事前baselineと最終Workerを比較し、R27に不要な差分を検出した。このまま通常Checkoutへcopyして他者差分を消さない。登録削除と日本語ラベルの成果を保持したまま次を合わせる。

- 通常CheckoutのRunnerSetupActionsには既存LoadingSkeletonのimportと、download loading時のSkeleton表示がある。Worker側でこれを消す必要はR27にない。通常Checkout（又はCoordinator保管のローカルbaseline）の同ファイルを読んで既存表示を保持し、接続手順の引用ラベル3箇所だけ変更する。
- 同baselineのtests/current-user/interaction.integration.test.tsのLoadingSkeleton検証（role、aria-busy、本文の非表示）を弱めない。R27で再読込ラベルを変更する必要がある箇所はラベルだけ同期し、既存assertを維持して新しい削除interaction Testを追加する。
- SourceScopeは既存の同2ファイル内。実装を追加拡張せず、上記の既存差分保持と影響するTestを検証する。通常CheckoutはWorkerが書かず、Session Worktreeだけ修正する。既存成果のTest50件をすべて繰り返す必要はなく、影響するCurrentUser／RunnerSetupケースを検証する。

## Coordinator acceptance (2026-10-03)

- Collected attempt-05 after Report/diff review; R26 is DONE. Relevant interaction tests: 24 passed, earlier transport/API suite: 50 passed. Typecheck, affected lint and diff check passed.
- All ten integrated normal Web files match the reviewed Worker snapshot. Existing LoadingSkeleton and its assertions are preserved.
- Actual Web BrowserApiClient and Control Plane removal route composed over loopback HTTP: 204/401/403/404/503 cases passed. Authentication/removal ports were isolated fixtures; no actual user registration changed. Real DB/session/ownership/concurrency checks already passed in R26 (5 cases).
- Component interaction tests verify confirmation, cancellation, Escape, focus return, duplicate prevention, success/failure/retry and ARIA semantics. Preview server returned HTTP 200 after launch adjustment, but Browser content could not be inspected. Manual Browser interaction and VoiceOver reading remain unverified. Only the created test tab/server were closed.
- No real user registration removal, Commit, Push or PR.
