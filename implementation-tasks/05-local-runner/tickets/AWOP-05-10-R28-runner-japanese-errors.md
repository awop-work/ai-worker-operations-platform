# AWOP-05-10-R28: Runnerアプリのエラー案内を日本語化

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- 依存：AWOP-05-10-R25（DONE）
- 優先度：P1
- 見積もり：2人日
- 対応要件：requirements/05-local-runner.md 8.2、利用者の依頼
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main

## 目的・対象

Runner設定アプリの利用者向けエラーを、原因と次の操作が分かる日本語にする。Native起動失敗、Server URL／登録コード入力、署名・対応Mac・インストール・接続・常駐開始の失敗、必要な関連処理中／結果の文言を既存動作のまま変更する。Raw stderrや内部エラーをGUIへ直接流さない。既存typed結果を最小の表示境界で日本語へ変換し、未知の失敗も日本語の再試行案内へfallbackする。秘密情報・ローカル絶対Path・内部Codeを説明本文へ出さない。Connection successをServer失効確認済み等と誤表示しない。

既存の操作名などユーザーが追うラベルも翻訳する場合は入力／ペースト／取消／終了／アンインストールを保ち、Webチュートリアルとのラベル差異をReportする。無関係なデザイン刷新やCLI／ログ全体の翻訳はしない。Versionを0.1.14でpackage／lockfileに揃え、配布物の再生成・署名・公証・ローカル更新はCoordinatorが行う。このMacへ再インストール・登録しない。

## Write Scope

- `native/runner-onboarding.swift`
- `native/runner-host.swift`
- `src/runtime/main.ts`（App登録結果の表示用typed code出力に必要な最小変更のみ）
- `package.json`
- `package-lock.json`
- `tests/unit/runner-onboarding-edit-menu.test.ts`
- `tests/unit/runner-onboarding-finish-button.test.ts`
- `tests/unit/runner-onboarding-uninstall.test.ts`
- `tests/unit/runner-app-removal.test.ts`
- `tests/unit/awop-05-10-r7-app-onboarding.test.ts`（App結果Writerの回帰検証）

## 受け入れ条件

- [x] Appの既知エラー／未知fallbackを日本語で案内し、生stderrや秘密情報をGUIへ出さない
- [x] 登録・ペースト・終了・アンインストール・失敗再試行・system CAの動作を保持し、必要な既存関連Test・型検査・Native Build・diff checkが成功する
- [x] package／lockfileは0.1.14で一致し、Coordinatorが署名・公証・ローカル配布checksumを検証する

## 開始Gate・検証・引渡し

R25 DONE、Runner Snapshotは通常とSessionで一致。署名済み前版はR25 signed DMGと復旧ZIPを保持する。アプリ検索に多数出るため展開済み過去App原本は利用者依頼で整理済み。Coordinatorは前版を一時領域へ展開して必要な入力とするか、固定Node入力から新版を生成する。既存Apple署名・公証承認の範囲を継続し、永続引渡し先 `implementation-tasks/acceptance-artifacts/AWOP-05-10-R28/` にDMGと復旧ZIPを保持し、検証後の展開済みAppは残さない。Workerは本物のApplications・Trash・Keychain・LaunchAgent・登録を変更しない。

## attempt-01後の継続

partialのNative日本語化と安全な未知fallbackは保持。実WriterのScopeを確認して上記main.tsと既存App onboarding testを追加した。英語stderr文字列のallowlist比較は、Appモードの既存typed結果codeに基づく最小表示へ置き換える。通常CLI／ログのContractを不用意に変えず、App用失敗出力だけ固定codeを受け渡す。成功済みの無関係な重い検証は繰り返さず、Writer／Native結果の接続と未知codeのfallback・秘密情報非表示を検証する。Web導入手順の英語ラベルとの差異も引き渡す。

## Report outcomeの分担

Coordinatorの署名・公証Gateが残ることだけでWorker担当をpartialにしない。実装と局所検証が完了していればcompletedで引き渡す。CoordinatorがGateを通してから受け入れる。attempt-02の成果は保持し、同じSnapshotの成功済み検証を繰り返さず、現在の差分・局所担当完了を確認してReportする。画面間の表記同期はR27へ引き渡した。

## Coordinator受入記録（2026-10-03）

attempt-03のcompleted Report、Write Scope、実差分、通常Runnerと最終Workerの10ファイル一致を確認。App登録失敗はtyped codeから日本語へ変換し、未知code／生stderrは表示しない。関連7ファイル33件成功、失敗0。署名済みコピーTrash Gateのskip1はR25で実署名・実Trashを成功確認済みで、その削除関数を変更していない。本Ticketの表示／結果Writerの検証はskipではない。型検査、Test compile、Native Build、diff checkは成功。通常Runnerでも配布用Buildを実行。

0.1.14の署名・Apple公証・staple・Gatekeeper・DMG検証が成功。HTTPS DMGとsidecarの実取得は200で、SHA-256は原本・sidecar・metadataと一致：`c5b99be8fcbcff51cf9c6f2a7fb36a4ec55c33f5b16c7ec3e6766db0d7e51b06`。永続原本は本Ticketのacceptance-artifacts配下にDMG／復旧ZIPとして保持。展開済みAppはZIP検証後に削除し、このMacへ再インストール・登録していない。Web導入手順の日本語ラベル同期はR27で継続する。Commit／Push／PR・Staging／本番公開は行っていない。
