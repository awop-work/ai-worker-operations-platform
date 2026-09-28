# AWOP-09-19-C36: Projectナビゲーションと本人メニュー

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2、利用者の2026-09-27画面指摘
- 親：AWOP-09-19
- 依存：AWOP-09-19-C9、AWOP-09-19-C29、AWOP-09-19-C30、AWOP-09-19-C35
- 所有Repository：`awop-web`

## 目的

Project名・相談・構成・本人Runnerへ、意味の分かる短い名称と操作で到達できるようにする。

## Write Scope

- `src/app/projects/[projectId]/layout.tsx`
- `src/app/current-user/`
- `src/app/project-switcher/`
- `src/app/request-center/request-center.tsx`（画面名と導線文言のみ）
- `tests/current-user/`
- `tests/project-switcher/`
- `tests/console-navigation/navigation.render.test.tsx`（ナビゲーションのRender／Interaction Testのみ）
- `tests/request-center/render.integration.test.ts`（画面名変更に伴う期待値の更新のみ）

## 対象

- [ ] サイドメニューの「概要」を外し、Project名から概要へ移動できるようにする
- [ ] 「依頼センター」を会話・依頼の用途が分かる短い日本語に変え、画面見出しと一致させる
- [ ] 「マップ」をC35の表示内容と揃った日本語の項目名にする
- [ ] 本人メニューの「参加中のプロジェクト」を押すと参加Project一覧を開き、C30の別Projectへ切り替えられる
- [ ] 本人メニューの「Runner」を押すと本人所有Runnerの状態・導入が開き、Logoutや実在する本人設定への導線と混同しない
- [ ] Runner取得導線の文言を利用者が行う操作に合わせる

## 対象外

- Project／Runner／Request API、Role・LogoutのContract変更
- Preview Fixture追加（C30）、Map本文変更（C35）

## 受け入れ条件

- [ ] Project名、相談、構成、本人RunnerへKeyboardとPointerで到達でき、現在位置が分かる
- [ ] 参加Project一覧からC30の別Projectへ切り替えて戻れる。Project越境の本人非公開情報は表示しない
- [ ] 本人Runnerはクリック時に本人所有分だけ表示し、Logoutの操作を保つ
- [ ] 390px／768px／1440pxでPopupが画面外へはみ出さず、Escape／Focusが機能する

## 検証

- [ ] Navigation／Current User／SwitcherのRender・Interaction Test、Typecheck、対象Lint、Build、`git diff --check`
- [ ] CoordinatorのChromeでProject切替、Runner Popup、3幅とKeyboard操作を確認

## 実装メモ

C9の本人メニューとC29の依頼画面、C35のMap名称が受入済みになってから同じ文言を使う。C30の別Project Previewを使って切替を検証する。実在しない個人設定画面へのリンクは作らない。

## Coordinator Review（attempt-01）

ChromeでProject一覧から別Preview Projectへ切替・復帰し、本人Runnerの展開、390px／768px／1440pxのPopup範囲、Escape後のTrigger Focusを確認した。WorkerのTypecheck、Lint、Build、対象Testは成功。一方、画面名を「相談・依頼」に変更したのに`tests/request-center/render.integration.test.ts`が旧「依頼センター」を期待している。変更内容とTestの整合を修正してから受け入れる。

## Coordinator Review（attempt-02）

旧名称を期待していたRender Testを「相談・依頼」へ更新し、対象5件、Typecheck、Lint、Build、差分検査の成功を確認した。ChromeでのProject切替・本人Runner・3幅・Escape／Focus確認と併せて受入条件を満たす。C36の10ファイルのみ`10a20e4`へCommitした。
