# AWOP-05-10-R23: Runner連携完了後に設定画面を終了する

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：requirements/05-local-runner.md の初回導入と常駐起動、利用者承認済みの終了ボタン
- 依存：AWOP-05-10-R20（DONE）
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main
- Base：main `76a2b60` とR20までの受入差分

## 目的

初回連携成功後のボタンがRegisteredで無効になり、初心者に設定画面を閉じる操作が分かりづらい。利用者は終了ボタンで設定画面を閉じ、常駐Runnerは継続する案を承認した。

## Worker担当

- Native設定画面の右下に日本語の「終了」ボタンを追加する。既存の接続／起動ボタンと重ならない小さな配置調整だけを行う。
- 未登録では無効。登録と常駐service起動が成功したら有効にする。入力不正、登録／install／service起動の失敗では完了扱いしない。処理中は無効にする。既に登録済みで画面を開いた場合は有効、service起動中は一時的に無効にし終了後に元の有効状態へ戻す。
- 「終了」は設定画面のNSApplicationだけをterminateする標準actionとする。LaunchAgent、常駐service、接続、認証情報、登録状態を停止／変更／削除しない。短い日本語で画面を閉じてもRunnerの常駐処理は終了しないことを伝える。登録完了と実ネットワーク接続成功は混同しない。
- 既存App／Editメニュー、Cmd+V、Secure入力、system CA、登録とinstall、service起動経路を保持する。未登録の標準Quitや閉じる操作を新たに制限しない。自動終了や常駐停止ボタンは追加しない。
- Versionはpackage.jsonとpackage-lock.jsonで0.1.11に揃える。既存依存は保持。
- TypeScriptから使い捨てSwift fixtureを組み立て、実UI状態更新と終了action配送を検証する。成功・失敗・処理中・再表示を確認し、成功後に標準actionがGUI終了へ届くことを確認する。Clipboard、実Keychain、通常DB、実登録、ユーザーのLaunchAgent操作はしない。必要なら合成の子Process応答とテスト専用Applicationを使用する。私有actionを試すための同一ファイルfixture結合も可。単なるSource文字列一致だけで動作検証を完了しない。

## Write Scope

- native/runner-onboarding.swift
- package.json
- package-lock.json
- tests/unit/runner-onboarding-finish-button.test.ts
- tests/unit/runner-onboarding-edit-menu.test.ts（必要な既存回帰期待値調整のみ）

## Coordinator担当

差分・AC・Worker検証を確認し、通常Runnerへ増分を統合する。既存固定Node入力とrelease toolingから0.1.11を生成し、永続引渡し先 `implementation-tasks/acceptance-artifacts/AWOP-05-10-R23/` のunsigned・signedへ保持する。既存の同じRunnerに対するApple署名・公証承認とKeychain認証を継続適用する。送信はアプリ・同梱Node・必要ライブラリの公証ZIPだけで、秘密鍵は送信せず、Staging／本番へ公開しない。署名・公証・Gatekeeper・DMG検証後、既存Appとローカル配布・metadataを0.1.11へ更新し、HTTPS実取得のchecksumを確認する。古い公開用0.1.10の2ファイルだけを削除し、受入済み原本は保持する。終了ボタンではGUIだけを終了する。現在のインストール先はAWOP-owned current配下で、更新時は既存manual update lifecycleの署名検査・state snapshot・migration・原子的切替・PAUSED再起動を使う。今回はNative UIのみの変更で、旧新版のruntime state契約が一致することを確認して対象Versionだけの明示的な恒等migrationを使える。実登録を追加せず、利用可能なら実GUIの設定済み終了ボタンと常駐継続を確認する。GUI unavailableでもWorkerの合成fixture検証は必須。

## 開始Gate

R20はDONE。通常RunnerとWorkerの対象3ファイルbaselineは一致し、保存済み。既存dirty差分は受入済みで非重複Scope、固定WorkerはIDLE。Session再起動、Task JSON作成、Commit／Push／PR、外部サービス、署名・公証、実登録はWorkerの範囲外。

## 受け入れ条件

- [x] 終了ボタンが未登録・処理中は無効、登録とservice起動成功後は有効、設定済み再表示では有効となる
- [x] 終了はGUIだけを閉じ、常駐処理・認証・接続・既存導入挙動を維持する
- [x] Version 0.1.11、状態遷移と終了actionの局所Test、既存Edit／system CA回帰、型検査、Nativeを含むBuild、diff checkが成功する
- [x] 署名・公証済み0.1.11を永続保持し、既存Appとローカル配布・metadataを更新して実取得checksum一致を確認する

UI Pro Max、TypeScript、choose-effective-testsの該当範囲で既存Componentを小さく変更し、テストのためだけの巨大な状態機械や汎用Layerを加えない。実GUIが利用できない場合は未検証範囲を明記する。

## Coordinator受入確認（2026-10-03）

- Attempt 02のReportと実差分を確認して回収済み。変更はWrite Scope内で、通常Runnerへの統合後も対象4ファイルがWorker成果と一致した。正式TicketとSummaryを正本とし、実装Task JSONは作成していない。
- 実Connect／Start actionの合成子Process fixtureで未登録・処理中・成功・失敗・再表示を確認。局所Test 3件、型検査、Nativeを含むBuild、diff checkが成功。終了actionは標準NSApplication terminateのみで、常駐停止・認証変更を追加していない。
- 0.1.11の署名・Apple公証・staple・Gatekeeper・DMG検証が成功。永続引渡し先のsigned DMGのSHA-256は `5a8e633ed9e0aaa5c1e66b7f4db835b958118b1e77bde16e064701a9805ee631`。ローカルmetadata、新公開DMG、HTTPS実取得、sidecarのchecksumが一致し、HTTP 200を確認した。
- インストール済みRunnerを既存manual update lifecycleで0.1.11へ更新した。旧新版のruntime 126ファイルが同一であることを確認し、対象Version限定の恒等migrationを実行。LaunchAgent再登録の2回の実行エラーは旧版へrollbackして復旧後、終了待ちを加えた再試行で更新成功。設定・認証を保持し、更新後は既存仕様のPAUSED起動となる。
- インストール済み設定画面で有効な「終了」を確認。UI自動化のAX clickはfocusだけだったため、focusしたボタンをSpaceで実行した。GUIプロセスの終了と、常駐RunnerのPID維持を確認した。実登録の追加は行わず、初回登録成功・失敗は合成fixtureで検証した。
- 新版確認後、旧0.1.10のローカル公開DMGとsidecarだけを削除した。R20の署名済み原本はchecksumを再確認して保持し、インストール済み旧versionも復旧用に保持した。ローカルのみの更新で、Staging／本番公開、Commit／Push／PRは実行していない。
- 永続Evidence: 本Ticketのacceptance-artifacts領域にunsigned／signed実体、local-release-verification.json、gui-finish-verification.jsonを保持。生の運用ログは外部向けEvidenceへ転載しない。
