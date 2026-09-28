# AWOP-09-19-C30: Project切替・依頼・MapのPreviewデータ

- 状態：DONE
- 優先度：P1
- 見積もり：5人日
- 対応要件：[03](../../../requirements/03-request-contract.md) 6.3、[08](../../../requirements/08-maps.md) 13.1〜13.10、[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.3、利用者の2026-09-27画面指摘
- 親：AWOP-09-19
- 依存：AWOP-09-19-C7、AWOP-09-19-C9、AWOP-09-19-C13、AWOP-09-19-C20、AWOP-09-19-C29
- 所有Repository：`awop-web`

## 目的

ローカルPreviewで参加Project切替、内容のある依頼一覧・詳細、保存済みMap画面を実際に確認できるようにする。

## Write Scope

- `tests/preview/fixtures.ts`
- `tests/preview/fixtures.test.ts`
- `tests/preview/server.ts`
- `tests/preview/browser-smoke.ts`

## 対象

- [ ] 現在のAWOP Local Preview Projectとは別の切替先Projectを1件設け、切替先は空の画面として区別する
- [ ] 本人にだけ見える未承認Requestの一覧と内容のある詳細・会話をPreview APIへ設ける
- [ ] 保存済みBaseline／Repository／Impact MapをPreview APIへ設け、Map画面の主要状態を表示できるようにする
- [ ] 既存の承認・Task・Runner・設定Fixtureを壊さず、Project境界とRoleを守る
- [ ] 管理者Previewの設定画面で参加者一覧を確認できるよう、参加者Dataと必要な設定応答を揃える。招待先の非公開情報は通常画面に出さない
- [ ] Previewの承認者表示を選択Roleの本人IDに合わせ、閲覧者など承認者でない利用者を「あなたが承認者」と表示しない
- [ ] Browser Smokeのreadiness probeをPreview fixtureの認証状態と揃え、未認証401を偽の起動失敗と扱わない

## 対象外

- 架空の本番データ、Production API／Domain／DBの変更
- 実際の外部AI CLI、Runner、GitHub接続の模擬成功
- MapをPreviewの画面内で推測生成すること

## 受け入れ条件

- [ ] Chromeで参加Projectの切替と戻りを確認でき、Projectを替えても旧Projectの非公開依頼を表示しない
- [ ] 依頼一覧から内容のある本人の依頼詳細を開き、一覧へ戻れる。別ユーザー／別Projectでは非公開依頼が見えない
- [ ] Map画面で保存済み内容を確認でき、Empty／Unavailableも別Scenarioとして区別できる
- [ ] 管理者の設定画面で参加者が表示され、Member／Viewerに管理者用の設定や招待情報が漏れない
- [ ] Role切替時、本人が承認者でない承認を本人の判断待ちとして表示しない
- [ ] 1440px／768px／390pxとKeyboard操作で代表導線を確認できる

## 検証

- [ ] Preview Fixture／Server／Browser Smoke Test
- [ ] `npm run preview:check`（認証を緩めずにreadinessを確認）
- [ ] 非公開RequestとProject境界の否定系
- [ ] Typecheck、対象Lint、Build、`git diff --check`、CoordinatorのChrome確認

## 実装メモ

C7・C9のPreview Scopeを含む実装は受入済み。C29とC20の画面は既存の公開契約へ接続し、Preview Serverはそれに応答するだけとする。C35のMap文言修正とはWrite Scopeが重ならない。

C9 attempt-06の`preview:check`は未認証readiness probeがFixtureの401を起動失敗と誤判定した。C30の`tests/preview/browser-smoke.ts` Scopeで修正し、認証・Project境界を弱めない。

## Coordinator Review（attempt-01）

Preview Check、Typecheck、Test、Build、対象Lint、差分検査の成功を確認。Chromeで別Projectへの切替と戻り、本人の依頼一覧・内容のある詳細、保存済み／空／取得不可のMapを確認した。合成Fixtureの承認Titleに英語の内部名称、`aiUsage`に`Preview only`が残り、概要で意味の曖昧な値になるため修正を依頼した。C40のAdmin参加者一覧をChromeで確認するため、Preview設定の参加者Data／応答も必要。本人以外・Project外の非公開依頼を公開しない境界を維持する。

## Coordinator Acceptance（attempt-03）

日本語Titleと契約に沿うAI利用値、管理者向け参加者3人の応答、Role別の承認者投影を確認した。Chromeでは管理者の参加者一覧と閲覧者の「あなたが承認者」誤表示解消、設定本文の非表示を確認。前回のChrome確認でProject切替・本人の依頼詳細・保存済み／空／取得不可のMapと3幅を確認済み。Workerの`preview:check`、対象Test 22件、Build、対象Lint、差分検査が成功し、後続C39-D0の同一Snapshotで全体Typecheck／Lintも成功した。Web commit `2350751`に4 Pathを実体化した。概要に他人の承認が残る表示Scopeは別途修正対象として追跡する。
