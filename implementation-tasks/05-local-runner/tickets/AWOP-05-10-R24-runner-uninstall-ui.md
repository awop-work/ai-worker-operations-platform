# AWOP-05-10-R24: Runnerアプリから常駐設定を含めてアンインストールする

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：requirements/05-local-runner.md の8.2 uninstall、利用者のアンインストール機能追加依頼
- 対応AC：下記受け入れ条件
- 依存：AWOP-05-10-R23（DONE）、既存installation lifecycleと登録state／Keychain境界
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main
- Base：main `76a2b60` とR23までの受入差分

## 目的

アプリをゴミ箱へ移すだけでは常駐RunnerとLaunchAgentが残る。Runnerの設定画面から利用者が確認して常駐停止・自動起動解除・AWOP所有のインストールと専用認証情報の削除を実行できるようにする。依頼は機能の提供であり、開発中に利用者の現在のRunnerを実際にアンインストールする許可ではない。

## 対象

- 日本語の「アンインストール…」を既存設定画面へ追加する。終了／接続ボタンと重ならず、登録済み・インストール済みで利用可能にする。未登録でもインストールが残っている場合は削除できる。接続／起動／削除処理中は競合操作を無効にする。
- NSAlertで「このMacからRunnerを削除しますか？」と、常駐停止・自動起動解除・Runner専用データ／認証削除の対象を伝える。「キャンセル」を安全な初期選択にする。取消では子Processも削除も実行しない。
- Nativeから既存App shellパターンで内部uninstall境界を呼び、既存uninstallRunnerDistributionと対象Binding限定のKeychain削除を再利用する。ユーザー入力の任意Pathや環境値を削除対象へ流さない。登録stateがない場合も、対象を確認できるインストールを削除し、存在しないCredentialを成功と区別して扱う。破損state／未知Bindingは推測でCredentialを削除せず安全なエラーとする。
- 登録state／本体／stateのrealpath・symlink境界を確認し、AWOP-owned領域の外へ削除を波及させない。LaunchAgent停止／plist解除失敗では本体と認証の削除へ進まない。重複実行・失敗後の再試行で成功を偽らず、安全な停止状態を維持する。
- Server失効は実在する承認済みContractで確認できる場合のみ確認済みとする。現行RunnerのCLI unregisterは未実装で、credential lifecycleはself-delete用と確認できていない。新Protocol／Control Plane APIを推測して追加しない。失効確認不能でも正本要件と既存lifecycleに従いLocal削除を完了し、「このMacからRunnerを削除しました。AWOPのRunner管理画面でも、このRunnerの登録を削除してください。」と残る操作を正直に表示する。Server確認を恒常的に成功へ偽装しない。
- 完了後は接続・起動・削除を無効にし、完了結果を読んで「終了」で画面を閉じられる。失敗時は日本語の説明と再試行導線を表示し、stdout／stderrやPath／Credentialを画面へ転載しない。実行中のApp／NodeがAWOP-owned versions内にある場合でも、削除後の動的Importや失われた実行ファイルへの依存で処理完了を壊さない。
- Applicationsなどに利用者がコピーした外側のAppは未知のPathを自動削除しない。残るコピーがある場合のゴミ箱への移動を文書に記載する。macOSのバックグラウンド一覧の表示が直ちに消える保証や全アプリの管理DBリセットは行わない。
- Versionを0.1.12へ揃える。既存の終了、Edit／Cmd+V、Secure入力、system CA、登録・起動経路を保持する。新依存、汎用cleanup framework、無関係のRefactorは追加しない。
- README／配布手順のuninstallを実際の画面操作へ更新する。既存文書の「Server失効未確認ならLocal削除しない」は正本要件・既存lifecycleと矛盾するため対象箇所を修正する。

## Write Scope

- `native/runner-onboarding.swift`
- `src/runtime/main.ts`
- `src/runtime/runner-app-uninstall.ts`（必要なら内部compositionの局所分離）
- `src/runtime/installation-composition.ts`
- `src/installation/installation-lifecycle.ts`（対象確認・安全な再試行に必要な最小変更のみ）
- `src/installation/launch-agent.ts`（解除不具合が実際に必要な場合のみ）
- `package.json`
- `package-lock.json`
- `README.md`
- `docs/dev/runner-distribution.md`
- `tests/unit/runner-onboarding-uninstall.test.ts`
- `tests/unit/runner-app-uninstall.test.ts`
- `tests/unit/awop-05-08-runner-installation-lifecycle.test.ts`
- `tests/unit/runner-onboarding-finish-button.test.ts`（既存回帰の必要調整のみ）
- `tests/unit/awop-05-10-r7-app-onboarding.test.ts`（既存回帰の必要調整のみ）


## 対象外

利用者の実Runner削除・実Keychain変更・実登録／失効、他Repository実装、Server API／Protocol追加、macOS全体のbackground DBリセット、ユーザーRepository／通常Worktree／Git・AI CLI Credential／他Runnerの削除、Commit・Push・PR、Session停止／再起動。署名・公証・ローカル配布切替はCoordinatorが担当する。

## 受け入れ条件

- [x] 画面のアンインストール操作と日本語確認・取消・処理中・成功・失敗・終了が実actionのfixtureで動作し、接続／起動との同時実行を防ぐ
- [x] 内部App shellから対象Runnerの既存lifecycle／Keychain境界へ到達し、常駐停止・plist解除・本体／専用state／対象Credential削除を行う。Server失効未確認は案内し、任意Path・symlink越境・未知Binding・停止失敗は安全に拒否する
- [x] 使い捨てhomeと合成portのIntegration検証で実ファイルの削除結果と保持対象、未登録、二重実行／再試行、失敗の状態を確認する。利用者のLaunchAgent・Keychain・登録・Repositoryは変更しない
- [x] 型検査、関連Test、Nativeを含むBuild、既存終了／Edit／system CA回帰、diff checkが成功し、Versionと文書が一致する
- [x] Coordinatorが通常Runnerへ統合し、署名・公証済み0.1.12を永続保持、新版App／ローカル配布metadata／HTTPS checksumを検証し、現行Runnerを削除せずアンインストール確認画面と取消を実機確認する

## 開始Gateと検証

R23はDONE。WorkerはIDLE、対象Runner Worktreeは同じBaseとR23成果を保持し、通常Runnerとの対象baseline一致を確認済み。既存受入差分を消さず増分だけ実装する。型・削除・認証・Native UI境界のためAWOP TypeScript、choose-effective-tests、UI品質の必要範囲を使い、通常の局所Testはnone profileで合成portと使い捨てDirectoryのみを使う。Workerは実機の破壊的検証を行わず、Reportに検証対象／未検証を明記する。

Coordinatorの署名・公証は既存の同一Appleサービス・Runner配布物・Keychain承認範囲のみを継続利用し、秘密鍵は送信しない。永続引渡し先は `implementation-tasks/acceptance-artifacts/AWOP-05-10-R24/`。更新は既存manual lifecycleの停止・snapshot・対象Version限定の明示的migration・atomic切替・PAUSED起動を保持し、今回のstate契約不変を実差分から確認する。旧0.1.11公開DMGとsidecarは新版検証後にだけ整理し、R23原本と旧installed Versionは復旧用に保持する。Staging／本番公開は行わない。

## Coordinator受入確認（2026-10-03）

- Attempt 01のReportと実差分を確認して_collect済み。変更はWrite Scope内で、通常Runnerへbaselineからの増分だけを統合し、対象13ファイルの一致を確認した。既存のR13／R18／R20／R23差分を保持した。
- 内部App shellはOS account homeを使い、UI／環境値から任意PathやBindingを受け取らない。既存LaunchAgent解除と対象Binding限定のKeychain削除を再利用し、登録stateの変更を停止後にも検知する。Server失効を確認済みと偽らず、Local削除後の管理画面操作を日本語で案内する。
- 使い捨てhomeと合成portで本体・state・plistの実削除、保持対象、未登録、未存在Credential、重複実行、停止／plist／Credential失敗後の再試行、Binding変更、symlink越境拒否、ロード元module削除後の結果出力を確認した。最終削除境界の27件と関連回帰39件が成功し、skipなし。型検査、Nativeを含むBuild、diff checkも成功。通常Runnerでは配布生成に必要なBuildを実行して成功した。
- 構造レビュー: Runtimeの実変更は既存main・installation composition・lifecycleと局所App uninstall moduleだけ。新依存・Server／Protocol追加・汎用cleanup層はなく、確認・副作用・結果の境界が既存責務と一致する。永続state契約に変更はない。新規uninstall moduleを除く既存Runtime変更は3ファイルだけで、他123ファイルが同一。対象Version限定の明示的な恒等migrationを使い、manual updateの署名検査・snapshot・原子的切替・PAUSED起動を保持した。
- 0.1.12のDeveloper ID署名・Apple公証・staple・Gatekeeper・DMG検証に成功し、インストール済みRunnerも0.1.12へ更新した。既存設定・認証を保持し、更新後のApp署名と常駐service稼働を確認した。
- 永続引渡し先のsigned DMG SHA-256: `a9b0fd958dece0a178d48e4df1acc17515b897541072a4f25a3834892c4c669c`。ローカル配布metadataとDMG／sidecarを更新し、HTTPS実取得のHTTP 200とchecksum一致を確認した。旧0.1.11公開DMGとsidecarの2ファイルだけを削除し、R23署名済み原本はchecksumを再確認して保持、旧installed Versionも復旧用に保持した。
- 署名済み新版とインストール済み新版で「アンインストール…」と日本語確認画面を実機確認した。Returnの初期操作はキャンセルで設定画面に戻り、取消前後で常駐service PIDが同じだった。実Runnerのアンインストール／実Keychain削除／実Server失効は実行していない。確認後の設定画面は利用者が操作できる状態で保持した。
- Evidenceは本Ticketの永続acceptance-artifacts領域のunsigned／signed実体、state-contract-verification.json、local-release-verification.json、gui-uninstall-verification.json。生の署名・更新ログはローカル運用用で外部へ転載しない。Staging／本番公開、Commit／Push／PR、Agent Session再起動は行っていない。
