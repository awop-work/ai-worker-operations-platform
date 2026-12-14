# R2-W00-PR80-path-check 実行Summary

- Task: R2-W00-PR80-path-check
- Worker: slot-2
- Attempt: 3da984b4-72f2-4ac6-915d-4528bad04aa6
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-14T09:32:20.632Z

## 実行結果

ec28e76f2からの4ファイルを静的に再確認しました。Finder起動後の制御端末依存は解消され、SEC-02の起動前検証、独立照合、取消・誤入力時の旧版保護を損なう新たな欠陥は確認できませんでした。既存の手動更新経路には実行中Taskの停止を防ぐ確認が不足しています。実機受入は未完了のためRELEASE_BLOCKERを維持します。

## 変更Path

- なし

## 検証

- git diff --no-ext-diff --no-textconv ec28e76f2 -- README.md crates/awop-runner/src/installation/install.rs crates/awop-runner/src/installation/update.rs docs/dev/runner-distribution.md: 差分4ファイル、167行追加、80行削除。変更箇所と呼び出し経路を静的に確認。
- git diff --no-ext-diff --no-textconv --check ec28e76f2 -- README.md crates/awop-runner/src/installation/install.rs crates/awop-runner/src/installation/update.rs docs/dev/runner-distribution.md: 終了コード0。
- 指定要件、Ticket、先行Summary、Swift Host、Rust導入・更新処理、署名検証、配布手順の静的照合: 05-local-runner §8.1・8.8、B-06、SEC-02、AC-36、AWOP-17-07-C1と照合。Rust試験46件、合成15例、固定AppleScriptのコンパイル成功は引き継ぎ情報。今回は実行していません。

## Findings

- 報告（未検証）: [P1・既存経路] native/runner-onboarding.swift:330-348、crates/awop-runner/src/installation/update.rs:114-131、crates/awop-runner/src/installation/launch_stop.rs:129-140。更新開始時や4項目の入力中にTaskを受領した場合、実行中Taskの有無を再確認せずLaunchAgentのbootoutへ進みます。docs/dev/runner-distribution.md:51の事前待機だけでは確認待ちの間の受領を防げません。requirements/05-local-runner.md:185-187が求める作業の非中断を保証できません。今回の差分による退行ではなく、implementation-tasks/EXECUTION_ORDER.md:30,120にある後続C2の受入時にも確認が必要です。
- 報告（未検証）: [確認済み] docs/dev/runner-distribution.md:50-58,86-182とREADME.md:116-126は、本人による公式ページ・実取得先の照合、対応CPU・OS、DMGハッシュ、Developer ID、Team ID、公証、版、固定Node.js 24.22.3の確認をFinder起動より前に置いています。外部検証は候補を実行せず、成功時だけ一時記録を残して終了します。
- 報告（未検証）: [確認済み] native/runner-host.swift:39-46、native/runner-onboarding.swift:363-375,481-545、crates/awop-runner/src/main.rs:388-423、crates/awop-runner/src/installation/install.rs:111-165,546-575。Finder経由の導入・更新はいずれも固定AppleScriptを使い、標準入力や制御端末に依存しません。CLIのinstall --distributionは引き続き操作中の端末を要求します。登録情報は登録専用プロセスのパイプに分離され、currentがある登録再試行では導入処理を省略します。
- 報告（未検証）: [確認済み] crates/awop-runner/src/installation/install.rs:92-130,294-397、crates/awop-runner-release/src/verify.rs:71-135,167-201、crates/awop-runner-release/src/sign.rs:494-558。一時記録をダイアログの初期値やスクリプトへ埋め込まず、独立入力4項目の完全一致を要求します。取消、時間切れ、異常終了、空欄、不一致は拒否します。専用コピーのSHA-256、再マウントした原本とのアプリ全体の一致、署名者、公証を確認します。正規取得元の真正性は本人による公式ページとダウンロード履歴の照合が前提です。
- 報告（未検証）: [確認済み] crates/awop-runner/src/installation/install.rs:482-521,759-850、crates/awop-runner/src/installation/update.rs:142-175,547-579。確認失敗は旧Runnerの停止・切替より前に処理を終了します。配置後にも再検証し、起動応答が不明な場合は停止と操作なしを確認できる場合だけ旧版へ戻します。合成試験ではダイアログ応答と再マウントを代替しています。
- 報告（未検証）: [検証限界] implementation-tasks/17-phase-2/tickets/AWOP-17-07-C1.md:50-54にある承認済みDMGでのFinder起動、実ダイアログ、登録、手動更新、拒否時の旧状態保持は未検証です。実機証拠の不足自体は製品不具合に数えていません。

## Follow-up

- 手動更新では、実行中Taskがある場合と安全停止を確認できない場合に旧Runnerを停止せず、更新を中止することを後続C2で確認してください。特に4項目の確認中にTaskを受領する場合を対象に含めてください。
- C1の正式受入では、承認済みの署名・公証済みDMGを使い、事前検証シェル終了後のFinder起動から導入・登録再試行・手動更新・取消・誤入力・後片付けまでの実測結果を記録してください。それまでRELEASE_BLOCKERを維持してください。
