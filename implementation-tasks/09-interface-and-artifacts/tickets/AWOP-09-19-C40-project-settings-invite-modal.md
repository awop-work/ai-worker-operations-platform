# AWOP-09-19-C40: Project設定の参加者と招待Modal

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2、利用者の2026-09-27画面指摘
- 親：AWOP-09-19
- 依存：AWOP-09-19-C9、AWOP-09-19-C17
- 所有Repository：`awop-web`

## 目的

Project管理者の設定画面では参加者管理を中心に表示し、招待の入力は参加者欄から開くModalへ移す。

## Write Scope

- `src/app/project-settings/project-settings.tsx`
- `src/app/project-settings/project-settings.module.css`
- `tests/project-settings/`（表示・招待Interaction Test）

## 対象

- [ ] 本文の「メンバー・招待」を「参加者」にし、招待一覧・保留状態・招待先の個人情報を通常画面から外す
- [ ] 参加者欄の追加操作から招待先メールとRoleを入力するModalを開き、既存の発行APIに接続する
- [ ] 招待の失敗・Version競合・再試行をModal内で伝え、Focus復帰・Escape・送信中の二重操作防止を保つ
- [ ] 「設定カテゴリ」の説明文、「Project作成時の初期値」、通常操作に不要な補助説明と生の内部IDを外す
- [ ] 参加者欄と招待Modalの重複見出しをなくし、招待入力の「Role」を「役割」と表示する
- [ ] Repositoryと他の設定Panelの本文幅・高さ・余白を揃え、Admin限定表示を保つ

## 対象外

- InviteのDB／API／失効・取消Contractの削除、メール配信変更
- 招待URLやTokenの表示、Member／Viewer向け設定画面、Role権限の編集

## 受け入れ条件

- [ ] Adminは参加者一覧から招待Modalを開き、成功・失敗を確認できる。招待一覧と招待先の個人情報は設定本文に出ない
- [ ] Member／Viewerの設定導線・本文の非表示、既存Role割当、Server認可とVersion境界を保つ
- [ ] ModalはKeyboard／Focus／Escapeで操作でき、390px／768px／1440pxで切れない
- [ ] 不要なカテゴリ説明・初期値表示・補助文・内部IDが通常画面からなくなる
- [ ] 参加者欄と招待Modalの見出しが重複せず、入力名を日本語で理解できる

## 検証

- [ ] Project設定Render／Interaction／API Client Test、Typecheck、Lint、Build、`git diff --check`
- [ ] CoordinatorのChromeでAdmin／Member／Viewer、Modal、3幅を確認

## 実装メモ

Invite状態と失効・取消は内部Contractとして保持する。画面から一覧を外しても、Serverの監査・認可・期限管理は変えない。C30のPreview Fixture、C36の本人メニューとはWrite Scopeが重ならない。

## Coordinator Review（attempt-01）

3 Pathの実差分、Project設定Test 20件、Repository Test 13件、Lint、Typecheck、Build、差分検査を確認。ChromeでAdminのModalを390px／768px／1440px確認し、横はみ出しなし。Escapeで閉じて招待ButtonへFocusが戻る。参加者欄の二重見出し、Modalの二重見出しと「Role」英語表記を修正依頼した。Admin参加者のPreview DataはC30側のFixture／Serverで補うまでChrome受入を保留する。

## Coordinator Review（attempt-02）

重複見出しと「Role」の修正を確認し、Project設定Test 20件、Repository Test 13件、Lint、Typecheck、Build、差分検査を確認した。Chromeの管理者画面では招待Modalが1見出しで表示され、入力名は日本語。390px／768px／1440pxでModalが収まり、Escape後は招待ButtonへFocusが戻る。Memberの設定本文は非表示。Web commit `77bebc2`として実体化した。管理者の参加者一覧はC30のPreview Data修正後に確認して受入する。

## Coordinator Acceptance

C30の最新PreviewでAdminに参加者3人の一覧と招待操作を確認し、Viewerには設定Nav・本文が表示されず直URLも拒否された。Modalの見出し・Focus・Escape・3幅はattempt-02で確認済み。招待先の非公開情報を本文に出さないRender Testと、Project設定Test 20件、Repository Test 13件、Lint、Typecheck、Build、差分検査を確認して受け入れる。
