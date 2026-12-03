# AWOP-05-03-D2-R6: async lifecycleの排他とAuthority liveness境界

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（PRレビュー追補）
- 種別：受入レビュー追補
- 対応要件：`requirements/05-local-runner.md` 8.4、8.6、`requirements/10-deployment-and-quality.md` 18.3
- 対応AC：AC-17、AC-21、20.1共通安全確認
- 親チケット：AWOP-05-03
- 対象Ticket：AWOP-05-03-D2
- 依存：AWOP-05-03-D2-R5、AWOP-05-05-C0のasync timeout契約

## 目的

非同期Authority応答の順序が入れ替わっても、古い結果が新しいrotation状態を消して`AVAILABLE`へ戻したり、同一Runnerで重複renewalを実行したりしないLifecycle境界を作り、C0 adapterのtimeout／cancellationをD2が安定理由Codeへ収束できる契約を固定する。

## Write Scope

- `src/local-runner/credential-lifecycle.ts`
- `tests/unit/awop-05-03-credential-lifecycle.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-03-D2-R6/`（新規Summaryのみ）

## 対象

- [x] 一つの`CredentialLifecycle` instance内の`inspect()`、`renew()`、`reauthenticate()`と、それらが状態を変更する内部処理を直列化またはoperation epochで保護し、await前のstale結果がawait後に`state`、`#pendingRotation`、Keychain後続処理をcommitできないようにする
- [x] delayed `inspect()`と`renew()`、concurrent `renew()`×2、`renew()`と`reauthenticate()`の競合で、重複rotation、Keychain上書き、Finalize前の`AVAILABLE`、新しいpendingの消失を防ぐ
- [x] C0 Authority adapterが有限deadline後にtimeout／cancellationをrejectした場合、D2は例外内容を公開せず安定した`CREDENTIAL_UNAVAILABLE`等へ収束し、`AVAILABLE`、Keychain後続処理、Session／Domain処理を先行させない
- [x] D2へnetwork timerやglobal mutexなどの将来用途の汎用基盤を追加せず、C0が各Authority Promiseをboundedにsettleさせる責務を契約として利用する
- [x] 既存のR3 terminal recovery、R5 ACK recovery、再認証必須sticky境界、Runner ID維持、不変の安全停止を維持する

## 対象外

- C0の実HTTPS／WSS wire、network timeoutの実装、Server Schema／Migration、Runner Session、Heartbeat、Domain処理
- rotation phase／terminal resolutionの意味変更（R3/R5で確定）
- 実macOS Keychain Evidence、PR Merge、Repository全体Full Check

## 受け入れ条件

- [x] 一つのLifecycle instanceで同時に開始したstate-changing入口は、実行順または明示したepoch順に一つずつcommitし、古いAuthority応答が新しいpending rotationを消去できない
- [x] delayed `inspect()`＋`renew()`、concurrent `renew()`×2、`renew()`＋`reauthenticate()`で、Keychain update／Finalizeの重複、未完了rotationの紛失、Finalize ACK前の`AVAILABLE`が発生しない
- [x] Authority adapterのtimeout／cancellation rejectionはD2の安定理由Codeへ変換され、reject前後のCredential plaintext、Raw Error、Network payloadを結果・Log・Local stateへ出さない
- [x] Authority adapterのbounded-settle責務、同一Runnerのactive rotation重複禁止、D2のsingle-instance排他の境界がC0契約と矛盾しない
- [x] 既存の40件相当の正常・失敗・retry・再起動・terminal resolution・秘密情報非開示テストがasync排他後も通る

## 検証

- [x] Unit Test：delayed `inspect()`＋`renew()`でstale inspect結果が新pendingを消去しない
- [x] Unit Test：concurrent `renew()`×2でreplacement保存・Finalize・rotation作成が重複しない
- [x] Unit Test：`renew()`＋`reauthenticate()`の競合で、明示再認証境界とKeychain順序を壊さない
- [x] Unit Test：Authority timeout／cancellation rejectionの安定理由Code、fail-closed、秘密情報非開示
- [x] Unit Test：R3/R5 recovery、idempotent Finalize、通常renewal、transient retry、Runner ID維持の回帰
- [x] 変更PathのTypecheck、対象Lint、対象Unit Test、`git diff --check`

## 実装メモ

Lifecycle instance単位の最小の直列化またはstale commit guardだけを使い、Repository全体や複数Runnerを束ねるscheduler／mutexは作らない。C0が所有するnetwork timeoutをD2へ移さず、adapterがtimeout／cancellation後にrejectする契約をC0 Ticketへ記録し、D2は既存の例外→安定理由Code変換でfail-closedにする。未settled Promise自体をD2で無期限に待つ設計を正当化せず、C0 adapterのbounded settleをIntegration Gateで確認する。

## Coordinator Review

2026-09-01、PR #62の全面再レビューで、R4のasync化後にLifecycle instanceの排他・世代guardがなく、古い`inspect()`が新しいpending rotationを消してFinalize ACK前に`AVAILABLE`へ戻せる競合、並行renewal／reauthenticationによる重複副作用が指摘された。また、R4がAuthority Promiseを単純awaitするだけで、C0 adapterのtimeout／cancellation後に必ずsettleする契約が未固定であることも指摘された。8.4／8.6／18.3の再接続・重複防止・安全停止に沿い、D2の最小instance排他とC0 adapterのbounded-settle責務を分離して固定する。

## Coordinator受入Evidence（2026-09-01）

- Worker-1のattempt 1／2 ReportとSummaryを確認し、実差分が`src/local-runner/credential-lifecycle.ts`、`tests/unit/awop-05-03-credential-lifecycle.test.ts`、R6 SummaryだけでWrite Scope内に収まっていることを確認した。
- Lifecycle instance内のpromise tailによる`inspect()`／`renew()`／`reauthenticate()`／`authorizeOperation()`の直列化、renewal single-flight、Finalize前の`AVAILABLE`防止、timeout／cancellation rejectionの安定Code化と非Secret境界を確認した。
- 初回レビューで検出したqueued malformed `renew()`の入力検証順序の回帰はattempt 2で修正され、valid inputだけが副作用なしno-opを利用し、不正inputは`CREDENTIAL_UNAVAILABLE`へfail-closedするUnit Testが追加された。
- 対象Unit Test 48件（48 passed／0 failed）、`npm run typecheck:runner`、`npm run typecheck:spikes`、変更PathのESLint、`git diff --check`をCoordinator側でも再実行し、すべて成功した。C0実wire／実bounded timeout実装、実macOS Keychain、Repository全体Full Checkは対象外としてIntegration Gate／PR CIへ委譲する。
