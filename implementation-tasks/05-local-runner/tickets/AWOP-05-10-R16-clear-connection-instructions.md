# AWOP-05-10-R16: 接続操作を短い順序付き手順へ整理する

- 状態：DONE
- 優先度：P1
- 見積もり：0.25人日
- 対応要件：requirements/05-local-runner.md 8.1、初回利用者に分かる説明へ直す利用者依頼
- 依存：AWOP-05-10-R14（DONE）
- 所有Repository：awop-web
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop
- Base：develop `ba687ac`とR11・R12・R14受入済み未Commit差分

## 目的と表示

導入手順3の長い段落を、1操作ずつの短い順序付きリストへ変更する。「接続先を調べる必要はありません」は削除する。発行する画面と貼付け先のアプリを明示し、次の順番にする。

1. このページで「登録コードを発行」を押します。
2. 「接続先をコピー」を押し、Runnerアプリの「接続先」欄に貼り付けます。
3. このページに戻って「登録コードをコピー」を押し、Runnerアプリの「登録コード」欄に貼り付けます。
4. Runnerアプリで「Install and connect」（インストールして接続）を押します。

番号は既存の4つの大手順との階層が分かるよう配置する。HTMLのp要素にolを入れず、意味のあるリストとして読み上げられるようにする。狭い画面でも折り返す。API・発行・Clipboard・期限処理は変更しない。

## Write Scope

- src/app/runner/setup/RunnerSetupActions.tsx
- src/app/runner/setup/runner-setup.module.css
- tests/runner-setup/interaction.integration.test.ts

説明・説明の描画・小手順のCSS・既存のリスト構造確認だけを変更する。

## 対象外

登録コード発行の障害修正、別の操作・状態処理、別ページ、Native、API、依存追加、Git書込み、Commit・Push・外部接続。通常Web checkoutに別作業の差分があるため、Coordinatorは今回の差分だけを局所統合する。Workerは実行先の既存受入差分を保持する。

## 着手Gate

R14受入済み。既存4手順・操作契約は固定済み。全WorkerはIDLEで対象Scopeの未完了attemptなし。既存Group BranchとBaseを確認。外部接続不要。登録コード発行の実障害調査はCoordinatorが別途進め、この文言変更の依存にはしない。

## 受け入れ条件

- [x] 手順3を指定した4つの短い操作へ分け、WebとRunnerアプリの操作場所が分かる
- [x] 正しいリスト構造と最小のCSSで縦配置・折り返しを保持する
- [x] 登録コード・Clipboard・期限処理などの既存操作を変更しない
- [x] 型検査・対象Lint・再compileした既存対象Test・diff checkが成功する

## Worker検証

awop-react-quality、ui-ux-pro-max、stop-ai-slop-jp、choose-effective-testsの該当する指針を使う。対象HTMLの意味と操作順を既存Testで確認する。数や全文字列だけを写すTestを増やさない。全体Build／全体Testは不要。

## Coordinator受入確認

completed Reportを読み、回収後の実差分とACを照合した。説明・描画・CSS・既存Test構造の3ファイルだけを変更し、発行／Clipboard／期限処理は無変更。Workerの型検査・対象Lint・再compileした7 Testとdiff checkが成功。通常Webへ今回の差分だけを適用し、別作業のLoadingSkeletonと発行結果の描画差分を保持した。統合後の型検査とHTTP 200、4つの小手順の文言・旧段落削除を確認。通常Webの対象Testも再compileし、7 pass／0 fail／0 skipを確認した。全体Build・PR・Commit・Staging配置は未実施。

別途発生した登録コード発行障害は、実POSTのHTTP 503、APP_BASE_URLのHTTP設定、HTTP developmentでRunner transportをUNAVAILABLEにする既存仕様と一致する。時間経過で解消する障害として扱わず、HTTPS起動の対応方針を別途確認中。この障害は文言変更の受入とは分離する。
