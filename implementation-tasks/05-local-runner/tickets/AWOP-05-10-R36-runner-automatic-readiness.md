# AWOP-05-10-R36: ローカル保存後の自動有効化と再接続の受領意思照合

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- 優先度：P1
- 見積もり：2人日
- 対応要件：requirements/05-local-runner.md 8.2
- 依存：AWOP-05-10-R31／R33／R34（DONE）、AWOP-05-10-R35（共有契約Mockで先行、受入前にAPI実装必須）
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：main

## 目的

「実行を許可」の正常保存後にR35のCOMPLETE_SETUPを送り、バックグラウンドRunnerが現在のSession・ローカル設定・Git識別・既存安全Gateを確認してRECONCILEを送る。保存や通信失敗、接続未確認を成功と偽らず、手動停止を解除しない。R35の共有契約を正本にし、内部API入力へlocalRoot・Owner・credentialを含めない。

設定保存完了と利用可能を区別して表示する。初回の表示は「設定を保存しました。接続と実行準備を確認しています。」、MANUALLY_PAUSEDなら「設定を保存しました。Runnerは一時停止中です。再開はAWOPのRunner画面から行えます。」など意味が明確な日本語にする。「実行を許可」の確認に、新しいTaskの受け取りを有効にすることを説明する。実行許可失敗／ローカル保存失敗ではCOMPLETE_SETUPもRECONCILEも送らない。保存成功後の通知失敗は設定を保持して安全な再試行を可能にし、Repository保存済みを未保存に戻さない。

再起動／通信再接続では受領Gateを安全に閉じ、永続設定の確認と現在の接続が成立してからR35のRECONCILEを使う。初回同意や手動停止を推測で上書きしない。追加Repositoryでも手動停止を維持する。Missing／変更されたGit root、失効したGrant、Restore／Cancel cleanupなどの既存安全停止中はAVAILABLE要求を送らない。バックグラウンドから手動RESUMEを実行しない。新規受領の意思と実行中Taskを混同しない。

同意／接続照合を実際のProduction compositionへ配線する。孤立したhelperだけで完了としない。既存Transport、登録state、Binding Storeを使い、照合するBinding identityの最小checkpointを必要ならAWOP所有stateへ保存する。必要な定期照合は既存Loop／Heartbeatに組み込み、別の無制御常駐プロセスを作らない。新規依存を追加しない。

## Write Scope

- `src/runtime/runner-repository-setup.ts`
- `src/runtime/runner-availability-sync.ts`
- `src/runtime/remote-cancel-production-host.ts`
- `src/runtime/remote-cancel-loop.ts`（既存Session照合の最小接続）
- `src/runtime/main.ts`（Production／App配線だけ）
- `src/cancel/remote-cancel-http.ts`（内部availability APIの最小接続）
- `src/cancel/remote-cancel-repository-binding-state.ts`（必要なローカルBinding列挙／checkpointのみ）
- `src/execution/runner-availability.ts`（既存受領Gateへの最小接続が必要な場合のみ）
- `native/runner-onboarding.swift`
- `tests/unit/runner-repository-setup.test.ts`
- `tests/unit/runner-repository-setup-ui.test.ts`
- `tests/unit/runner-availability-sync.test.ts`
- `tests/unit/awop-05-04-runner-availability.test.ts`（変更した場合のみ）
- `tests/unit/fixtures/runner-repository-setup-child.ts`
- `tests/integration/runner-repository-setup.test.ts`
- `tests/integration/runner-availability-sync.test.ts`
- `README.md`
- `docs/dev/initial-analysis-repository-binding.md`

Version変更／署名・公証／実ユーザーRunnerの操作／Repository解除UI／Protocol変更／Commit・Pushは対象外。手書きFixtureはTypeScriptとし型検査に含める。Scope不足はCoordinatorへ返す。

## 受け入れ条件

- [x] 許可＋永続保存成功後だけCOMPLETE_SETUPを送り、接続／ローカル識別／安全Gate確認後だけ現在SessionのRECONCILEを送る
- [x] 初回同意で利用可能となり、手動一時停止は追加設定／再起動／再接続でも維持する。保存後通信失敗は情報を保持して再試行できる
- [x] 実Production compositionで働き、新規受領と実行中Taskを区別し、未設定／資格失効／Git不一致／Cancel cleanup／Restore停止を迂回しない
- [x] 対応Unit／Git永続化Integration／Native操作／型検査・Native Build成功。R35実APIとのE2EはCoordinatorに必要入力を渡す

## attempt-01回収・レビュー

completed Reportを回収。設定保存後の同意checkpoint、現在のTask Sessionを再利用する既存Loop、Production compositionの受領Gate、手動停止を解除しないDevice要求、Native表示の実差分を確認した。Workerは型検査・Test compile・対象66件（skipなし）・Native操作1件・Native Build成功を報告。実Installed service＋使い捨てGit／永続stateのIntegrationは固定HTTP Mockであり、実Serverの検証ではない。

R35実APIがまだ未実装のため、ACを完了扱いにせずIN_PROGRESS／REVIEWを維持する。初回保存・接続照合、手動停止後の再接続／追加保存と明示再開、Session／Generation／資格／Grant、既存安全停止の実結合をCoordinatorが確認してから受け入れる。通常Checkoutへの統合・配布は未実施。

## Coordinator acceptance

Integrated the scoped changes into the normal checkouts. Runner test compilation, Control Plane generation/typecheck/test build, and Web typecheck passed. The typed fixture used awop_test, synthetic identities and Git repositories, trusted local HTTPS, the installed Runner production loop, real Owner sessions and the real Web API adapter. It passed initial automatic activation after durable consent, transient retry, manual pause preservation across setup/reconnection, explicit resume followed by reconciliation, existing safety gate rejection, Git identity mismatch rejection, CSRF rejection and revoked Device rejection. Task/Cancel dispatch used EMPTY fixtures; actual Task/VM execution is covered separately by existing checks and R35 required DB tests.

Evidence is retained under `acceptance-artifacts/AWOP-05-10-R38/readiness-e2e.mts` and `readiness-e2e.log`. All four acceptance criteria were verified. No user Runner operations or development database changes were performed. Release remains R38.
