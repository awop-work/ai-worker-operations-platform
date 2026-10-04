# AWOP-05-10-R43: アンインストールでServer登録と全連携を自動解除

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- 優先度：P1
- Group Branch：coordination/runner-setup-copy-20261002
- 見積もり：2人日
- Integration target：main
- 対応要件：requirements/05-local-runner.md 8.2、利用者のアンインストール時自動解除依頼
- 依存：AWOP-05-10-R25（DONE）
- 受入Gate：AWOP-05-10-R42の実APIとの結合成功（固定Contractで並行実装可）

## 目的・固定Contract

既存アプリの「アンインストール…」からMac内とAWOP側をまとめて解除する。確認画面には、このRunnerの全Project／Repository連携も解除することを日本語で明示する。ローカルRepository／通常Worktree／Git・AI Credentialと他Runnerは残す。

既存登録stateに保存されたHTTPS OriginへPOST `/api/runner/v1/unregister`、Bearer Device Credential、JSON `{runnerId, restoreGeneration}`。正常204だけを解除確認とする。固定HTTPS Originと既存Keychain Bindingを使い、リダイレクト・越境・Credential転送・HTTP緩和・生payloadログを許さない。

確認取消は副作用なし。対象App検証→常駐停止→Server解除→対象Device Credential／local state／配布物／Applicationsコピー削除。通信失敗・認証失敗・204以外はアプリ・Credential・登録stateを残し、停止状態で同じ画面から再試行。応答紛失後の再試行も同じBindingで解除を確認する。Server解除成功後にローカル削除が部分失敗した場合の再試行を保ち、未登録でAppだけ残る場合はServer解除不要と区別する。未知／破損stateを未登録扱いで削除しない。

完了文言は「このMacのRunnerとAWOPの登録を削除しました。」など実結果に合わせ、Webへの削除誘導を不要にする。失敗は「AWOPの登録を解除できませんでした。接続を確認して、もう一度アンインストールしてください。」等の具体的な日本語。既存安全条件・停止失敗時の保持を維持する。

## Write Scope

- `src/runtime/runner-app-uninstall.ts`
- `src/runtime/installation-composition.ts`
- `src/installation/installation-lifecycle.ts`
- `src/cancel/remote-cancel-http.ts`（固定自己解除adapterの必要部分だけ）
- `native/runner-onboarding.swift`
- `tests/unit/runner-app-uninstall.test.ts`
- `tests/unit/runner-onboarding-uninstall.test.ts`
- `tests/unit/awop-05-08-runner-installation-lifecycle.test.ts`
- `tests/unit/runner-app-removal.test.ts`（削除順序回帰だけ）
- `tests/integration/runner-self-revocation.test.ts`
- `README.md`
- `docs/dev/runner-distribution.md`

不足する実PathはCoordinatorへ返す。他Repository・通常Checkout・他者差分・実ユーザーRunner・Keychain・Applications・外部接続・Commit／Pushは操作しない。

## 受け入れ条件

- [x] 確認画面で全連携解除を伝え、取消では停止／送信／削除しない
- [x] 正常時はServer解除確認後にMac内を削除し、Webへの操作を要求しない
- [x] 通信・認証・停止・部分削除失敗で必要な状態を保持し、同じ画面から再試行。応答紛失・Server解除済み・未登録を正しく区別する
- [x] 越境／破損Binding拒否、Repository・他Runner保持、対象Test・型検査・Native Build・diff check成功
- [x] R42実APIとの専用Fixture結合で成功／失敗／再試行を確認。署名配布と利用者App更新は別Gateであり未実施と明記

## 検証分担・準備

R25 DONE、固定Contract、非重複Scope、IDLE Workerを確認してREADY。Worker局所Test・型・Native Buildを行い、実ユーザーAppを操作しない。成功済み全体検証を繰り返さない。CoordinatorがR42必須DBと実API結合を確認するまで最終受入しない。

## Coordinator受入

attempt-01 Reportを確認・回収。対象11Pathの差分とNative確認・取消・完了／部分失敗の表示、固定Originの204限定adapter、停止→Server解除→Local削除の順序を確認。pending Bindingと解除済みreceiptにより通信失敗／応答紛失／Credential削除失敗の再試行を維持し、通常認証への再利用を防ぐ。型検査・対象48Test成功、署名済みTrash fixture一件は実行条件によるskipとして区別。Native Build・diff成功。R44の実Runner／Route／専用DBでGuardと正常・通信失敗・応答紛失／Local部分失敗の四件がpass4／fail0／skip0。実User App／Keychain／登録は変更しておらず、署名新版配布と利用者App更新は未実施。五ACを受入。構造レビューは既存境界の維持、共有Http／Lifecycleへの局所接続と必要なretry記録のみで追加抽象化なしを確認。
