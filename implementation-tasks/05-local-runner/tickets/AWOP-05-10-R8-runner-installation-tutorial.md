# AWOP-05-10-R8: Runner導入チュートリアル

- 状態：DONE
- Group Branch：coordination/runner-tutorial-20261002
- 所有Repository：awop-web
- Integration target：awop-web develop
- 優先度：P1
- 対応要件：requirements/05-local-runner.md 8.1・8.2、利用者のチュートリアルページ作成依頼
- 依存：AWOP-05-10-R7（DONE）
- 見積もり：0.5人日

## 目的

名前メニューのRunnerを導入から参照できる、初めての利用者向けチュートリアルページを作成する。既存のDMGとアプリ設定、Webの接続コード発行を順序どおり説明する。新しい登録方式や配布APIは追加しない。

## 画面と固定範囲

URLは/runner/setup。タイトルはRunnerの導入手順。既存AWOP Consoleのテーマ・文字・余白・focusを使用し、見出しと番号付き4手順で読む。狭い画面では1列で横スクロールを出さない。既存名前メニューのRunnerを導入領域へ常時表示の導入手順を見るリンクを追加する。Runner状態や配布Metadataの取得中・失敗時でも説明ページのリンクは使える。

手順は(1) 名前→Runnerの既存ボタンからDMGをダウンロード、(2) DMGを開いてAWOP Runner.appをApplicationsへドラッグし起動、(3) 名前→Runnerの既存発行画面で登録コードとServer URLを取得しAppへ入力してInstall and connect、(4) 既存Runner情報の再取得で接続状態・AI CLIの利用可否を確認。初回登録時の接続とTask受領可能状態は区別し、macOSログイン時はPAUSED、受領可能への変更はWebで行う既存契約を守る。

対応環境は既存B06ポリシーを参照。登録コードは10分・1回限り、期限切れ/使用済みは再発行。Server URLはWebの発行結果をそのまま使うHTTPS。ローカルHTTPや証明書検証の回避を案内しない。Node事前導入やTerminalのinstall/registerを必須にしない。Task実行は別操作であり、アプリを開くだけでAIが作業開始すると誤解させない。新しい秘密値やコードをページへ保存・渡さない。

## Write Scope

- src/app/runner/setup/page.tsx
- src/app/runner/setup/runner-setup.module.css
- src/app/current-user/CurrentUserMenu.tsx
- tests/current-user/interaction.integration.test.ts

## Read Scope

- src/app/current-user/
- src/app/runner-settings/
- src/app/layout.tsx
- src/app/globals.css
- tests/current-user/
- package.json
- .agents/skills/awop-web-ui/

## 受け入れ条件

- [x] /runner/setupが表示され、4手順・対応環境・接続コード期限とHTTPS・接続確認を説明する
- [x] 名前メニューのRunnerを導入から導入手順を見るリンクで遷移でき、loading/error中でもリンクを隠さない
- [x] 未実装操作やTerminal必須手順を案内せず、現在のアプリ/Webのラベルに合う
- [x] 既存デザイン・keyboard focus・狭い画面の読みやすさを維持
- [x] 変更範囲のLint・型検査・Buildと差分確認を実施。既存関連Unitが必要なら対象だけを使う

## 制約

製品変更はWorkerが担当。正式Ticket/SummaryをWorkerは変更しない。既存の配布・接続コードUIとAPIは作り直さない。静的な説明ページをServer Componentで構成し、新しいAPI取得・polling・進捗保存・外部画像/フォント・依存追加は不要。Client stateや巨大Componentを新設しない。小さな静的表示に実装を写したテストを新規追加しない。Git操作・PR・外部接続・Staging・署名・実HOME installはWorker範囲外。正常Build後に全体テストを重複実行しない。

## ページ単体での利用経路

/runner/setupはProject layoutの外側にあり、Project画面の名前メニューを表示しない。説明中のダウンロード・登録コード発行へ戻れるよう、ページの先頭に/projectsへの「AWOPに戻る」Linkを置く。説明ページから戻れない状態を完了にしない。利用者向け本文ではTaskをタスクと表記する。

## attempt 01の継続

成功済みBuildと型検査は再利用する。既存テストのリンク0件期待を、導入手順を見るのhref=/runner/setup確認に変更する。新しいTest追加や全体再実行は不要。戻るLinkと本文のTask表記を修正し、対象Lint・型検査・既存current-user対象Test・diff checkだけで完了する。

## 受入Evidence（2026-10-02）

Worker attempt 02の4ファイル差分を確認。対象Lint、型検査、既存current-user Test 15件成功。attempt 01のBuild成功を再利用し、静的Route生成を確認。ローカルWebへ今回の差分だけを統合し、/runner/setupのHTTP 200・4手順・AWOPに戻るLinkを確認。狭い画面の1列表示と共通focus指定はCSSで確認した。ブラウザ操作環境が利用不可のため、画面キャプチャによる確認は未実施。Staging反映・PR・Commitは今回未実施。

## ローカル整理（2026-10-02）

利用者承認により最新develop基準の専用Group Branchへ成果をまとめ、Web Commit `cc4fb36`に保存。Push・PR・Staging反映は未実施。
