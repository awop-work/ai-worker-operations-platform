# AWOP-05-10-R33: Runner終了処理中の再起動を防ぐ

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- 優先度：P1
- 見積もり：1人日
- 対応要件：requirements/05-local-runner.md 8.1、8.2、利用者の起動ボタン修正依頼
- 依存：AWOP-05-10-R32（DONE）
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main

## 目的

登録済みRunnerの設定画面で起動操作を少し間隔を空けて繰り返すと失敗する問題を修正する。利用者の「停止中はボタンを押せない」は、Task availabilityのPAUSEDではなく、プロセス終了処理中の重複操作を抑止する要求として扱う。PAUSEDでも起動操作は可能とする。

## 根拠

現在のstartInstalledRunnerServiceはbootout直後にbootstrapし、Nativeは子CLI終了時に起動ボタンを再有効化する。Coordinatorの別名LaunchAgent実機検証では通常のsleepプロセスは6回成功したが、SIGTERMで終了を遅延するNodeではbootoutがexit 0でも直後のbootstrapがexit 5になった。タイムアウトではなく、終了未完了時の起動拒否を再現。実Runnerでの原因確定とこの安全性の修正を区別し、既存処理を追ってから最小修正する。

## Write Scope

- `src/installation/installation-lifecycle.ts`
- `src/installation/launch-agent.ts`
- `src/runtime/main.ts`（起動CLI境界が必要な場合だけ）
- `native/runner-onboarding.swift`
- `tests/unit/awop-05-08-runner-installation-lifecycle.test.ts`
- `tests/unit/awop-05-04-launchagent.test.ts`
- `tests/unit/awop-05-10-r7-app-onboarding.test.ts`
- `tests/unit/runner-onboarding-start-button.test.ts`（必要なNative操作回帰）
- `tests/fixtures/runner-start-transition.ts`（必要な隔離macOS検証。TypeScript）
- `tests/fixtures/runner-start-transition-service.ts`（隔離サービスの型検査対象Source）

## 方針

停止開始から終了確認、起動完了または明確な失敗まで起動ボタンを無効化し、処理中と分かる日本語を表示する。現在のUI disableを保持し、OS側の遷移が残ったまま早期に操作可能へ戻さない。終了を伴う経路では終了完了を確認してからbootstrapする。固定sleepだけで完了扱いにせず、有界の確認で未完了／確認不能を失敗とし、成功を偽装しない。必要なPID／LaunchAgent確認は対象Runnerだけに限定し、無関係なprocessのkillやLaunchServices resetをしない。

リポジトリ登録、PAUSEDからAVAILABLEへの変更、アンインストール、Repository解除UI、配布Version変更、署名、公証、配布切替は対象外。登録情報・Keychain・実ユーザーRunnerの停止／再起動はWorkerによる実測対象にしない。APIや広い共通抽象化を新設しない。

## 受け入れ条件

- [x] 終了処理が遅い対象では完了確認前にbootstrapしない。稼働中／停止済み／終了中の反復と有界失敗を検証する
- [x] 停止・起動処理中はボタンのクリック／キーボード重複操作を防ぎ、処理中を日本語で表示する。成功／失敗後は適切に復旧できる
- [x] リポジトリ未登録でも起動でき、Task availability／登録／Repository権限を変更しない
- [x] 関連TypeScript／Native Build／回帰テスト成功。実macOSの遅延終了プロセスで反復起動を確認し、隔離LaunchAgentと生成物を後片付けする

## 検証と担当

WorkerがSource・最小回帰・型検査・Native Buildを担当する。実機操作にHost制限がある場合は修正／型検査を継続し、実機GateはCoordinatorへ渡す（外部Blocker扱いにしない）。Coordinatorは同じ遅延終了FixtureでOS終了／再起動の実機Gate、差分・AC、最終受入を担当する。成功済み全体テストを繰り返さない。Reportに実差分と未検証項目を記録する。製品Sourceの変更をCoordinatorに依頼しない。

## Coordinator検証記録

attempt-02のFixtureを許可済みの実macOS環境で実行し、遅延SIGTERM終了を伴う停止・再起動6回成功と専用LaunchAgent／一時Directoryの削除を確認した。製品Sourceの実機Gateは成功。検証サービスの手書きJavaScript文字列を型検査対象TypeScriptへ移す追加修正を同じTicketで継続する。

最終受入: attempt-03を回収し、型検査対象のTypeScript Fixtureを確認。変更後のmacOS Fixtureも遅延終了・再起動6回成功、専用登録と一時生成物の削除を確認。attempt-01／02の関連回帰・Native操作・Native Buildの成功を保持。通常Runnerへ対象8ファイルをbyte一致で統合。実ユーザーRunnerの登録・Repository権限・Task availabilityは変更していない。配布0.1.15には未反映のため新版配布を別Ticketで行う。
