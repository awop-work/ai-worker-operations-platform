# AWOP-05-10-R11: Runner導入手順を操作に必要な説明へ絞る

- 状態：DONE
- 優先度：P1
- 見積もり：0.25人日
- 対応要件：利用者の「導入手順にユーザーへ表示しなくていい情報がいろいろある」依頼、requirements/05-local-runner.md 8.1・8.2
- 依存：AWOP-05-10-R10（DONE）、AWOP-05-10-R9（DONE）
- 所有Repository：awop-web
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop
- Base：develop `ba687ac`

## 目的と固定範囲

導入手順ページの文言を、利用者がその場で行う操作に絞る。ユーザーから個別項目の指定はないため、元に戻せる表示整理としてCoordinatorが以下の範囲を選んだ。4つの手順、操作ボタン、既存APIと動作は維持する。

1. Runnerをダウンロードする：ボタンを選ぶ説明だけにする。対応環境は既存ダウンロード欄へ一度だけ表示する。Intel Macへ誤って案内しないよう、OSの値に短く「（Apple Silicon）」を添え、macOS 26.xと対応CPUの両方を維持する。別行や追加セクションにはしない。
2. アプリを移して起動する：DMGを開き、AWOP Runner.appをApplicationsへドラッグし、そこから起動する説明だけにする。Node.jsとTerminalの補足を削除する。
3. 登録情報をアプリへ入力する：登録コードを発行し、表示されたServer URLと登録コードをアプリへ入力して実在する「Install and connect」を選ぶ説明にする。HTTPSというプロトコルの補足を削除する。登録コードが10分・1回限りで、期限切れや使用済みは再発行するという短い説明は発行欄へ置く。
4. 接続を確認する：情報を再読み込みし、名前メニューのRunnerで接続状態を確認する説明へ簡潔にする。

導入文は「Runnerをダウンロードし、アプリからAWOPに接続します。」程度に短くする。アプリを開くだけではタスクが始まらないという補足を削除する。末尾の「利用前に確認すること」セクションを削除し、重複する対応環境、ログイン時の一時停止、接続とタスク受領の内部状態、ローカルHTTP／証明書検証の注意を表示しない。不要になった同セクション専用CSSだけ整理する。

Project未選択時の説明・選択Link、戻るLink、対応OS、ダウンロード不可理由、登録期限、失敗時の再試行は維持する。登録処理・HTTPS検証・CSRF・期限cleanup・二重発行防止・Task受領・Runnerアプリ・配布物は変更しない。

## Write Scope

- src/app/runner/setup/page.tsx
- src/app/runner/setup/RunnerSetupActions.tsx
- src/app/runner/setup/runner-setup.module.css
- tests/runner-setup/interaction.integration.test.ts（既存期待値の調整が必要な場合のみ）

## 受け入れ条件

- [x] 4つの番号と操作の対応を保持し、説明は利用者の操作に絞る
- [x] Node.js／Terminal／プロトコルと証明書／タスク受領やログイン時状態の補足と末尾の重複セクションを削除する
- [x] macOS 26.x／Apple Siliconはダウンロード欄、10分・1回限りと再発行案内は登録欄に集約する
- [x] Project未選択、戻るLink、loading／error／disabled、再試行、登録動作を維持する
- [x] 対象Lint・型検査・既存runner-setup Test・diff checkが成功し、実差分をCoordinatorが確認する

## 検証と実行条件

文言・不要な表示領域の整理だけで、操作StateとRouting境界は変えない。choose-effective-testsに従い、新しいTest Fileや実装を写す文言Testは追加しない。既存runner-setup Test 4件を実行し、必要なら古い表示期待だけ調整する。Build／全体Testの重複実行は不要。実ブラウザ確認はCoordinatorが行い、できない場合は未確認として記録する。

製品変更はWorker、正式TicketとSummaryはCoordinator。Write Scope以外、Git操作、外部接続、実コード発行、配布物生成、Commit／Push／PRはWorker範囲外。Coordinatorから提示された方針を実装し、追加の仕様や画面を作らない。

## Coordinator受入（2026-10-02）

attempt 01／02のReportと3ファイル差分を確認して回収した。4手順と操作の対応を保持し、Node.js・Terminal・プロトコル／証明書・タスク受領／ログイン時状態の補足と末尾の重複セクションを削除。対応環境はダウンロード欄、登録期限・再発行は登録欄に集約した。操作State・API・Routingの変更はない。型検査、対象Lint、既存導入Test 4件（失敗・skipなし）、diff checkが成功。新しいTestや全体Buildは不要と判断した。

通常のローカルWebの専用Preview Branch `local/runner-setup-copy-preview-20261002`へWorkerの最終3ファイルだけを反映し、実装Worktreeとの全ファイル一致を確認した。Project Contextあり／なしの実HTTPがいずれも200。実HTMLで4手順、不要文言の削除、戻るLink、Contextありの対応CPUと登録期限、ContextなしのProject選択導線を確認した。Browser操作環境が利用不可のため画面キャプチャによる確認は未実施。既存next-env.d.tsの生成差分を保持した。

2列GridによるZ順の配置理由を利用者へ説明した。今回の依頼範囲は文言整理であり、配置は変更していない。Commit・Push・新しいPR・Staging反映は未実施。
