# AWOP-09-23-C0: タスク作成と相談再開のWeb導線

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：[02](../../../requirements/02-project-access.md) §4.3、[03](../../../requirements/03-request-contract.md) §6.1、[09](../../../requirements/09-interface-and-artifacts.md) §14.1・§15.2
- 対応AC：親AWOP-09-23の全画面導線AC
- 関連親チケット：AWOP-09-23
- 依存：AWOP-09-03、AWOP-09-04、[AWOP-09-21-C1](./AWOP-09-21-C1-fixed-role-auth.md)（いずれもDONE。C1は[Control Plane PR #120](https://github.com/awop-work/awop-control-plane/pull/120)で受入・develop統合済み）
- Execution Repository：`awop-web`
- Environment Profile：`none`
- Canonical Group：AWOP-09-23
- Integration target：`develop`
- Delivery Branch：`delivery/awop-09-23-task-creation`

## 目的

親Ticketの承認済み導線を既存のTask一覧・Request画面・Navigationの小さな変更で実現する。

## Write Scope

- `src/app/project-dashboard/project-dashboard.tsx`（ProjectTaskListの入口だけ）
- `src/app/project-dashboard/project-dashboard.module.css`（作成／再開リンクの整列だけ）
- `src/app/project-settings/project-settings-api.ts`（server-computed `REQUEST_CREATE`の読取とfail-closed判定）
- `src/app/projects/[projectId]/layout.tsx`（タスク／RequestのNavigationだけ）
- `src/app/projects/[projectId]/requests/page.tsx`（既存画面の初期表示選択だけ）
- `src/app/request-center/request-center.tsx`（初期タブ・見出し・戻るリンクだけ）
- `src/app/request-center/request-center.module.css`（必要な局所表示だけ）
- `tests/project-dashboard/project-entry.render.integration.test.ts`
- `tests/project-dashboard/render.integration.test.tsx`
- `tests/request-center/render.integration.test.ts`
- `tests/project-navigation-label.test.ts`（通常CI対象の導線回帰）
- `tests/console-navigation/navigation.render.test.tsx`（今回変わる期待値だけ）
- `tests/preview/browser-smoke.ts`（今回変わるNavigation期待値だけ）
- `tests/task-creation-navigation.test.ts`（既存Testで不足する場合に限る通常CI対象回帰）
- `tests/task-creation-access.test.ts`（Role／permission結果に応じた表示とfail-closed回帰）

## 対象

- [x] Task一覧のヘッダーに「タスクを作成」と「作成途中の相談」へのProject内リンクを設ける。Taskが0件でも作成リンクはserver-computed `REQUEST_CREATE`がtrueの場合だけ表示する
- [x] 新規は既存Request画面の新規タブ、再開は本人の非公開相談一覧タブを開く。query等の明示指定を使い、未指定・不正値では新規を安全な既定にする
- [x] Request画面の見出しを作成フローとして分かる表記にし、本人一覧を「作成途中の相談」と表示する。既存privateRequestsForUserの認可補助・非公開状態filterは変更しない
- [x] 「相談・依頼」の独立Navigationを外し、Request一覧／詳細でも「タスク」を現在地として表示する。タスク一覧へ戻るリンクを置く。既存Request詳細URLは維持する

## 対象外

親Ticketの対象外を継承する。新しいCRUD・API Route・Task状態・権限は追加しない。AWOP-09-21-C1は別Repositoryで実装する先行依存として扱う。Workerは正式Ticket／Summary、Commit、Push、Install、外部サービス接続を行わない。既存のnext-env.d.ts生成変更は触らない。

## 受け入れ条件

- [x] 0件Task一覧はserver-computed `REQUEST_CREATE`がtrueのときのみ新規リンクを表示し、再開リンクを含む正しいProjectとタブを指定する
- [x] 再開一覧は既存の本人・Project境界を保ち、既存Chatへのリンクが動作する
- [x] Request一覧・詳細がタスクNavigationへまとまり、一覧へ戻れる。既存作成・回答・承認処理を変更しない
- [x] 狭い画面で入口が重ならず、実リンクとしてキーボードで利用できる
- [x] Viewer、追加RoleなしMember／Project Admin、403、未解決permission、Project不一致では新規リンクが隠れ、追加Roleありではserver projectionに従う。対象Test・Typecheck・変更Path Lint・差分検査が成功し、通常CIに回帰Testを含む
- [x] Control Plane AWOP-09-21-C1／PR #120の追加Role認可を受け入れた。最終HeadのCritical DB Gate成功後に`develop`へ統合され、Request Creatorだけが`REQUEST_CREATE`で許可される

## 検証

既存render harnessを優先し、入口のhref、初期タブ、Navigationのactive、本人・Project否定系を検証する。単なる同文言のTestを大量に足さない。対象Testの実行方式はpackage.jsonと既存harnessを読む。通常CIの対象外にだけ新しい検証を置かない。既存Request API／Logicの境界否定系は変更せず必要な既存Testで確認する。

Workerは変更に直接関係する対象検証を1回実行し、同一Snapshotで成功した全体検証は繰り返さない。一般回帰は最終PR CIへ委譲できる。局所Validation完了時はcompleted Reportを返し、実Staging未実施だけでpartialにしない。

## Coordinator最終受入Evidence

completed Reportとレビュー修正後の13ファイルの実差分を確認した。Web PR #24 Head `084992b40c50941069ac8d1e5075adb4233dc7ca`の通常Testは18 pass／0 fail／0 skip、[Web CI check #77（run 36729086579）](https://github.com/awop-work/awop-web/actions/runs/36729086579)成功。Typecheck、変更Path Lint、Build、差分検査も成功。本人以外・別Project・承認済みの依頼を非表示にする既存検証も成功し、API・DB・認可・承認処理とTask検索／絞り込みは変更していない。

狭い画面はflex-wrap・min-width・mobileの伸縮指定を、キーボード操作は実リンク・44px高・focus-visibleを差分で確認した。実Browserの目視確認とStaging Deployは未実施。通常CI対象外のconsole-navigation全体には既存のhome-route期待値矛盾1件が残るが、今回のRequest対象Testは成功した。

Web PR #24 Baseはdevelop `acbd756311090d688f2a6c2a5f88263b2857574e`。Control Plane PR #120の最終Head `3e62adc9117b6eff7d70d07c83c9881818b419b1`で[CI run 36742563202](https://github.com/awop-work/awop-control-plane/actions/runs/36742563202)の`check`とCritical DB Gateが成功し、Gateは24 pass／0 fail／0 skip。PR #120はmerge commit `d513d206e070a7f09d356200e9901c5997d3e729`で`develop`へ統合済み。この先行条件を受け入れ、本Ticketを`DONE`とする。新Navigation Testは内容を変えず`tests/task-creation-navigation.test.ts`へ配置し、既存`tests/project-navigation-label.test.ts`のMap Testを保持。最終配置で2/2成功、Skip 0。製品SourceのレビューでScope外変更、追加依存、不要な抽象化がないことを確認した。

## Coordinator READY確認（初回実装時）

統合時の注意：最新`origin/develop`には`tests/project-navigation-label.test.ts`で既存Map Navigation文言を検証するTestがある。Session Baseにはないが、今回追加する通常CIのRequest Navigation Testと両立させ、既存Map Testを削除・上書きしない。参照は`git show origin/develop:tests/project-navigation-label.test.ts`。このFileの単一局所Testだけで統合を確認でき、成功済み画面Test全体の再実行は不要。

2026-09-30利用者が短い導線案を承認し、Ticket化・実装・親完了後のPRを依頼した。依存2親は正式TicketでDONE、既存Request UI／Task UI／本人filterは実装済み。ここは初回実装時の開始確認であり、AWOP-09-21-C1／Control Plane #120は後続レビューで先行受入条件として固定した。最新developからの専用Delivery Branchへの抽出をCoordinatorが所有する。TypeScript／Next.js／React／有効なTest選択の共通Skillを適用する。

## 2026-09-30 レビュー修正・先行Gate解消

P1ではserver-computed `REQUEST_CREATE`の意味がAWOP-09-21-C1に依存するため、[Control Plane PR #120](https://github.com/awop-work/awop-control-plane/pull/120)を[Web PR #24](https://github.com/awop-work/awop-web/pull/24)より先に統合する順序を追加した。P2ではWrite Scopeへ`src/app/project-settings/project-settings-api.ts`と`tests/task-creation-access.test.ts`を追加し、最新Web Head／CI evidenceへ同期した。

レビュー時点ではControl Plane PR #120のHead `6752655908859f853e6d0bfafc810cd652cd1a4b`／[run 36721176552](https://github.com/awop-work/awop-control-plane/actions/runs/36721176552)でCritical DB Gateが失敗していたため、本Ticketを一時`BLOCKED`として統合順序を固定した。その後、最終Head `3e62adc9117b6eff7d70d07c83c9881818b419b1`の[run 36742563202](https://github.com/awop-work/awop-control-plane/actions/runs/36742563202)で`check`とCritical DB Gateが成功（24 pass／0 fail／0 skip）し、2026-09-30T17:06:02Zにmerge commit `d513d206e070a7f09d356200e9901c5997d3e729`で`develop`へ統合された。先行条件は解消済み。

## Ticket ID訂正

利用者の指示で正式IDをAWOP-09-23へ訂正した。Worker割当とattempt 1 Reportは旧ID AWOP-09-22-C0で生成・回収済みであり、同じ実装とValidationをこのTicketへ引き継ぐ。再実装や同一Snapshotの再試験は行わない。旧IDのReport artifactは履歴として保持する。
