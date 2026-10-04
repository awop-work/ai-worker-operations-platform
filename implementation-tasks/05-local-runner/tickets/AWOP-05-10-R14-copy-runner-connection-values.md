# AWOP-05-10-R14: 導入ページから接続先と登録コードをコピーできるようにする

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：requirements/05-local-runner.md 8.1、利用者のServer URLを知らずに初回設定できるようにする依頼
- 依存：AWOP-05-10-R12（DONE）
- 所有Repository：awop-web
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop
- Base：develop `ba687ac`とR11・R12受入済み未Commit差分

## 目的

利用者にServer URLの知識を要求せず、登録コードの発行結果として取得した実接続先とコードを、それぞれアプリへコピー・貼付けできるようにする。新しい自動登録やdeep linkではなく、既存の発行結果と2入力欄の対応を明確にする。

## 表示と動作

- 利用者の追加指示により、page.tsxの冒頭「Runnerは、このMacをAWOPにつなぐためのアプリです。全4手順です。上から順に進めてください。」を削除する。別の説明文へ置換しない。タイトルと4手順を維持する。
- 手順3に、接続先を調べる必要はなく「登録コードを発行」で接続先とコードが表示される、と短く説明する。
- 発行結果の実serverUrlのそばに「接続先をコピー」、実pairingCodeのそばに「登録コードをコピー」を置く。結果がない、期限切れ、発行中は古い値のコピー操作を出さない。
- 「接続先をコピー」→アプリの「Server URL」欄へ貼付け、「登録コードをコピー」→「Pairing code」欄へ貼付け、と順番に日本語で案内する。R13で加わる日本語入力名にも対応する。Install and connectの実ボタン名は維持する。
- クリックした値だけnavigator.clipboard.writeTextへ渡す。自動コピー、実データのLog・Storage保存、独自URLへのコード埋込みや外部送信を追加しない。
- コピー成功をrole=statusで短く通知し、失敗／clipboard APIなしでは手で選択してコピーできる案内を表示する。実値の表示を消さず、成功と誤表示しない。
- 発行結果の変更・期限cleanup・unmount・Project Context切替後に、以前のコピー結果を通知しない。新発行とコピーPromiseの競合を最小の状態／refで扱う。再発行・二重発行防止・10分／一回限り条件を維持する。
- R12の縦1列とR11の簡素化を保持する。Project ContextなしでAPIやclipboardを呼ばない。

## Write Scope

- src/app/runner/setup/page.tsx
- src/app/runner/setup/RunnerSetupActions.tsx
- src/app/runner/setup/runner-setup.module.css
- tests/runner-setup/interaction.integration.test.ts

## 対象外

API／Protocol変更、登録コード自動発行、永続保存、polling、deep link、Native修正、接続先の固定値・window.locationからの推測、別ページ、依存追加、Clipboard読取。

## 受け入れ条件

- [x] 指定された冒頭の説明を削除し、代わりの冗長な説明を追加しない
- [x] 発行結果の実接続先とコードをそれぞれ明示操作でコピーでき、貼付け先が日本語案内から分かる
- [x] 未発行・期限切れ・Contextなしでコピーを提供せず、秘密値をLogや永続Storageへ追加しない
- [x] clipboard未対応・失敗時に手動コピーへ案内し、成功と誤表示しない
- [x] 再発行・期限切れ・unmount後の古い非同期結果を表示せず、既存登録条件を保持する
- [x] 型検査、対象Lint、再compileした対象Test、diff checkが成功する

## Worker条件

awop-react-quality、awop-nextjs、awop-typescript、choose-effective-testsに従う。既存4件を維持して、クリックした値の選択、コピー失敗とAPIなし、発行結果の変更／期限切れ後の古いPromise解決を意味のある対象Testで確認する。最小のケースにまとめる。全体Build・全体Testは不要。実コード発行、Git書込み、Commit／Push／外部接続は行わない。

## Coordinator受入確認

4対象Fileの実差分、型検査・対象Lint・再compileした対象Test 7件のEvidenceを確認。コピー対象の選択、失敗／clipboardなし、再発行・期限切れ・unmountとProject切替後の古い結果抑止を照合。ローカルWebへ同一差分を反映し、Contextあり／なしのHTTP 200、冒頭説明なし、4手順、両コピーの操作案内と貼付け先を確認した。実登録コード発行と実BrowserのClipboard操作は未実施。既存next-envの生成差分を保持した。
