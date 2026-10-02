# AWOP-05-10-R10: 導入手順の番号と操作を対応付ける

- 状態：DONE
- Group Branch：coordination/runner-tutorial-20261002
- 所有Repository：awop-web
- Integration target：awop-web develop
- 対応要件：利用者の「チュートリアルなので番号と操作は紐づけて」依頼
- 依存：AWOP-05-10-R9（DONE）
- 優先度：P1
- 見積もり：0.25人日

## 目的・固定範囲

/runner/setupの番号付き4手順と実操作を、同じ手順カード（ol/li）の中で対応付ける。上部に全操作を別置きする現在の配置をやめる。

1. DMGをダウンロードする：説明・対応OS・ダウンロードLink/未取得理由を手順1の中へ。
2. アプリをApplicationsへ移す：説明だけ、架空のWeb操作は追加しない。
3. Webで発行した情報をアプリに入力する：発行ボタン・発行中/失敗表示・Server URL/登録コード/期限を手順3の中へ。
4. Webで接続状態を確認する：再読み込みボタン・登録済みRunner件数/失敗表示・名前メニューで状態を確認する説明を手順4の中へ。

説明の「このページの」など曖昧な参照は同じカードのボタンとの関係がわかる文に整える。番号付き手順を一組だけ表示する。説明・Metadata・戻るLinkと注意事項、Project Contextなしの説明とProject選択導線を維持する。操作Stateと既存readは共通一組で管理し、カードごとの取得やProvider等の新しい基盤は増やさない。Server/Clientをまたぐfunction propは使わない。既存API・CSRF・期限cleanup・二重発行防止・Context検証・HTTPS・ダウンロード検証・名前メニューを変更しない。

## Write Scope

- src/app/runner/setup/page.tsx
- src/app/runner/setup/RunnerSetupActions.tsx
- src/app/runner/setup/runner-setup.module.css
- tests/runner-setup/interaction.integration.test.ts

## Read Scope

- src/app/runner/setup/
- src/app/current-user/
- src/app/runner-settings/
- tests/runner-setup/
- .agents/skills/awop-web-ui/
- package.json

## 受け入れ条件

- [x] 番号付き手順は1組で、ダウンロードは1、登録コードは3、接続確認は4の各li内に置く
- [x] 手順2の実アプリ操作説明、Project Contextなしの4手順と選択導線を維持
- [x] 既存取得/登録動作と安全条件を維持し、API取得をカードごとに増やさない
- [x] 狭い画面・focus・戻るLinkを維持し、不要な上部操作枠/CSS・重複説明を除去
- [x] 対象Lint・型検査・既存導入Test・Build・diff check成功。既存Testに各操作のli位置確認を足す程度とし、新規Test File/過剰なTest追加は不要

## 実行条件

既存R8/R9の未Commit成果を引き継ぐ。Scope競合なし、依存Gate成立済み。ui-ux-pro-max、awop-react-quality、awop-nextjs、choose-effective-testsを適用する。製品コードはWorker、正式Ticket/SummaryはCoordinator。Git・外部接続・実登録発行・Stagingは対象外。成功済み全体Testを繰り返さない。

## 受入Evidence（2026-10-02）

Worker attempt 01の4ファイル差分を確認。olは1組、各li内に手順1ダウンロード、手順3登録発行・期限、手順4再取得・状態を配置。手順2とContextなしの説明/選択導線を維持し、State/APIの重複なし。対象Lint・型検査・既存導入Test 4件・Buildが成功。ローカルWebへ今回の差分だけを反映し4ファイル一致、HTTP 200と実HTMLの1組/4手順/操作配置を確認。diff check成功。画面キャプチャ・実登録発行・Staging反映・Commit/PRは未実施。

## ローカル整理（2026-10-02）

利用者承認により最新develop基準の専用Group Branchへ成果をまとめ、Web Commit `cc4fb36`に保存。Push・PR・Staging反映は未実施。
