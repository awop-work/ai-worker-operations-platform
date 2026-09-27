# AWOP-09-19-C13: Request作成と自分の非公開Request一覧

- 状態：DONE
- 優先度：P1
- 見積もり：4人日
- 対応要件：[03](../../../requirements/03-request-contract.md) 6.1〜6.3、[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 親：AWOP-09-19
- 依存：AWOP-09-19-C12、AWOP-09-19-C13-I1
- 所有Repository：`awop-web`

## Dispatch準備

C12はDONE。Control PlaneにRequest CollectionのGET／POST、Request ConversationのGET／POST、Approval APIがある。既存Collection GETは承認済み公開投影のみを返すため、本人の未承認Requestを再読込後も一覧できるC13-I1の受入が必要。WebにはRequest Detailのみがあり、Collectionと新規作成画面がない。専用DB・外部接続は不要。Web Group Branchは`coordination/awop-09-19-ui-review-followup`。Worker-1 attempt-01（`web`）は部分成果を回収済み。

## 目的

Project参加者がWeb ChatからRequestを作成し、自分の未承認Requestだけを一覧・再開できるようにする。

## Write Scope

- `src/app/projects/[projectId]/requests/page.tsx`
- `src/app/projects/[projectId]/layout.tsx`
- `src/app/request-center/request-center.tsx`
- `src/app/request-center/request-center-api.ts`
- `src/app/request-center/request-center-logic.ts`
- `src/app/request-center/request-center.module.css`
- `src/app/request-contract-approval-api.ts`
- `tests/request-center/`
- `tests/console-navigation/`
- `tests/request-contract-approval.test.ts`

## 対象

- [ ] 既存のRequest Collection／Conversation／Approval Browser APIを使い、ChatからRequest作成・質問回答・Contract確認・承認へ進める
- [ ] ログイン本人が作成した未承認Requestだけを非公開一覧に表示し、既存Request Detailへ遷移できる
- [ ] ProjectナビゲーションからRequest Centerを開ける。Request一覧とRequest Detailで現在位置が分かり、一覧へ戻れる
- [ ] Request Detailで不足情報への回答を送信でき、既存のCSRF cookieを利用する
- [ ] Project Role／Request作成Permission、Loading／Empty／Unavailable、Validation、Retry、承認後の共有状態を表示する

## 対象外

- [ ] Request／Task Contract Domain、永続化、APIの変更
- [ ] 他人の未承認Request、会話履歴、Project全体一覧の表示
- [ ] Terminal経由のRequest作成

## 受け入れ条件

- [ ] PermissionのあるProject参加者がChatからRequestを作成し、会話で不足情報を補い、承認画面へ到達できる
- [ ] 承認前の一覧・詳細・会話は作成者本人以外へ漏れず、別Project／別ユーザーのRequestを表示しない
- [ ] Request作成拒否、入力不備、通信失敗、再試行を利用者に区別して表示し、Taskを承認前に生成しない
- [ ] PC／Tablet／390pxで主要操作とKeyboard操作を完了できる
- [ ] Request CenterへProjectナビゲーションとKeyboard操作で到達でき、Request Detailから一覧へ戻れる
- [ ] Request CenterのRender／Interaction Test、Typecheck、Lint、Build、`git diff --check`が通る

## 検証

- [ ] Request Collection／Conversation／ApprovalのClient Test
- [ ] 未承認Requestの本人限定表示とProject境界を確認するTest
- [ ] ProjectナビゲーションのRequest Center到達・現在位置を確認するTest
- [ ] Request Detailの質問回答でCSRF tokenを使うClient Test
- [ ] Typecheck、Lint、Build、`git diff --check`

## 実装メモ

既存の`src/app/projects/[projectId]/requests/[requestId]/page.tsx`と`src/app/request-contract-approval.tsx`を再利用する。Requester privateとProject公開後の境界は`requirements/03-request-contract.md` 6.3を維持する。

## Coordinator Review

- attempt-01のReportとWeb実装を確認した。Request作成、回答送信、本人・Project・承認前状態の絞り込み、失敗後の再試行、および対象Typecheck／Lint／Build／Testは成功している。
- Control Planeの既存Collection GETは承認済み公開投影だけを返す。今回の一覧は作成したRequestを現在の画面状態へ加えるだけで、再読込後に本人の未承認Requestを復元できない。Requirement 03 6.3の本人限定公開を維持したCollection読取をC13-I1で追加する。
- C13-I1の受入後にWeb Clientを本人用読取へ接続して残りの受入条件を確認する。C13はIN_PROGRESSのままとし、まだ受入しない。
- attempt-02はcompletedとして収集したが、ReportとSummaryにCommit SHAがなく、canonical Web Group Branch `coordination/awop-09-19-ui-review-followup`の履歴はD3 commit `160df0c`のままで、C13変更9 Pathを含むCommitが確認できない。このため現状はACとValidationのReviewに使える統合差分がなく、受入しない。C22の同一Repository作業を先に終えた後、現行Group Branch上へC13の9 PathをmaterializeしてCommitし、Commit SHA・Scope・Typecheck／Test／Lint／Build／差分検査を再報告する。
- C22の実装はGroup Branch commit `f64f218`にmaterializeされ、Coordinatorが1440px／768px／390pxの画面確認を完了した。C13とはWrite Scopeが重ならず、実行順も並行可能とするため、前回完了報告済み成果を現行Group Branchへ反映するattempt-03をWorker-1へDispatchした。Commit SHA、Path、Test Evidenceを確認するまで受入しない。
- attempt-03は`d994701`にC13の9 Pathをmaterializeし、型検査、Lint、Request Center Test、Buildが成功した。Coordinator確認でRequest CenterのRoute自体は存在する一方、Project navigationには一覧Routeへのリンクがなく、要件09の主要画面として利用者が発見・到達できないことを確認した。navからの到達、現在位置表示、Request Detailから一覧へ戻る操作をWrite Scope／AC／Testへ明記して同Ticketを継続する。C13はIN_PROGRESSのままとし、受入しない。
- attempt-03のChrome操作ではRequest作成と本人用一覧への表示、Request Detailへの到達を確認したが、Detailの回答送信は「安全な送信に必要なトークンを取得できません」で停止した。`request-contract-approval-api.ts`は`meta[name='csrf-token']`を読む一方、WebのRootLayoutにそのmetaを生成する箇所がなく、既存Clientは`__awop_csrf` cookieを利用している。回答送信もこの既存CSRF cookieに合わせる変更とClient TestをWrite Scope／ACへ追加し、C13はIN_PROGRESSのままとする。
- attempt-04はcompletedで収集。commit `b0a5931`はProject navに依頼センターを追加し、一覧／Detailのactive labelと一覧へ戻るKeyboard linkを実装。報告のnavigation／Request Center Test、Typecheck、Lint、Build、差分検査は成功した。C13 Scope内の`request-contract-approval-api.ts`とそのClient Testは変更されておらず、Chromeで確認したDetail回答送信のCSRF token不足が残るため受入しない。既存`__awop_csrf` cookieを使う実装とFocused Testを行う。
- attempt-05はcompletedで収集。報告は`request-contract-approval-api.ts`と`tests/request-contract-approval.test.ts`の修正および検証成功を記載したがCommit SHAがなく、canonical Web Group Branchはattempt-04 commit `b0a5931`のままで、2 Pathの差分を確認できない。実差分を推測して受け入れず、同じCSRF修正をGroup BranchへCommitし、Commit SHA・変更Path・検証結果を報告するよう再Dispatchする。
