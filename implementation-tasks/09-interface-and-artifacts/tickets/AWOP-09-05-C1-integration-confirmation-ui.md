# AWOP-09-05-C1: Integration Confirmation画面

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.3、16
- 対応AC：AC-14
- 親チケット：AWOP-09-05
- 依存：AWOP-09-05-C0、AWOP-04-11

## Write Scope

- `src/app/project-dashboard/project-dashboard-api.ts`：既存Dashboard Read契約に対するIntegration Confirmation候補・Evidence参照・対象Snapshot／Remote Commitのstale判定入力のParserだけ
- `src/app/project-dashboard/project-dashboard-logic.ts`：Confirmationの表示・送信可否・stale拒否を表す型と純粋な表示判定だけ
- `src/app/project-dashboard/project-dashboard.tsx`：Integration ConfirmationをMap Change Approvalと分離した表示と、最新対象の再確認を経た送信操作だけ
- `src/app/project-dashboard/project-dashboard.module.css`：上記Confirmation UIの最小表示スタイルだけ
- `tests/project-dashboard/`：Integration ConfirmationのParser／表示／Evidence必須／stale拒否を検証するTestと専用Fixture

既存Control Plane API／Domain／認証・認可、Remote統合実行本体、Map Change Approval、Runner、Protocol、`src/browser/api-client.ts`、Package、共有設定、Ticket、README、`EXECUTION_ORDER.md`、mainは変更しない。既存Read契約で必要入力が不足する場合は別Repositoryへ実装を広げず、`partial` Reportで不足境界を返す。Evidence本文、Raw Log、完全Diff、秘密情報、任意Remote操作を自動送信しない。

## 目的

自動確認不能なRemote統合について、候補と必要Evidenceを表示してIntegration Confirmationを独立操作として実装する。

## 対象

- [x] Confirmation候補と必要Evidenceを表示する
- [x] Evidence参照を選択して確認する
- [x] stale Snapshot／Remote Commit操作を拒否する

## 受け入れ条件

- [x] EvidenceなしでRemote統合済みにできない
- [x] Map Change Approvalと同じ操作へ統合しない
- [x] 最新対象を確認して送信する

## 検証

- [x] Integration Confirmation UI Test

## Coordinator回収記録（2026-09-21、attempt-01）

- `worker-host/worker-1/AWOP-09-05-C1/attempt-01/coordination-report.json`を確認し、`_collect AWOP-09-05-C1`で`REVIEW / partial`として回収した。変更はWebの8 Pathに限定され、Typecheck、対象TypeScript／ESLint、focused Parser／Logic／Dashboard Test 15件、Render 9件、Build、`git diff --check`が成功している。
- Confirmation候補、必要Evidenceの選択、Evidenceなし拒否、Snapshot／Remote Commitのstale拒否、Map Change Approvalとの分離は確認できる。一方、既存Dashboard Read projectionにConfirmation入力がなく、認可済みBrowser Write Routeもないため、production `TaskDetail`から送信経路へ接続できていない。
- この不足はC1のWeb Write Scope外のControl Plane／API契約であり、C1を`DONE`へ受入しない。同じUI差分は保持し、Control Planeの正式な追補TicketでRead／Write契約を成立させた後に、C1のproduction接続と最終Validationを再Dispatchする。`_block`は実行せず、C1は`IN_PROGRESS`を維持する。
- 追補Ticket：[AWOP-09-05-C1-I1](./AWOP-09-05-C1-I1-dashboard-integration-confirmation-contract.md)を起票し、Control Plane側のRead／Write契約を先行して成立させる。C1-I1受入後に、同じWeb差分へproduction API接続を追加してC1を再検証する。

## Coordinator継続記録（2026-09-21、production Writer追補）

- C1-I1のattempt-01は、Dashboard Read／Route境界を実装したが、現行production compositionに安全なlifecycle Writerがなく`partial`となった。推測した永続化や直接DONE遷移は追加していない。
- この不足をWeb Ticketへ混ぜず、[AWOP-09-05-C1-I2](./AWOP-09-05-C1-I2-integration-confirmation-lifecycle-writer.md)としてControl Planeのproduction composition／Writer追補へ分離した。I2はI1の既存差分、D2／D3、C0の成果を依存として`READY`化後、`none`／`control-plane`でDispatchした。
- I2 attempt-01のpartialで、既存Task lifecycleにIMPLEMENT Fact-update Portがないことが判明した。この不足を[AWOP-09-05-C1-I3](./AWOP-09-05-C1-I3-implementation-fact-lifecycle-port.md)として分離し、I3→I2再Dispatch→I1再検証→C1の順に進める。C1は`IN_PROGRESS`を維持する。

## Coordinator Dispatch記録（2026-09-21、IMPLEMENT Fact-update Port追補）

- I2のpartial Attemptを`_request-changes AWOP-09-05-C1-I2`で閉じ、Ticketは`IN_PROGRESS`のままI3後の再検証待ちとした。`AWOP-09-05-C1-I3`はI2の不足Portを別Scopeへ分離し、I2のproduction compositionとAWOP-10-04の`task-state-repository.ts`競合を避けて`READY`化した。
- I3を`none`／`control-plane`でworker-1のattempt-01へDispatchした。I3受入後にI2を再Dispatchし、I1再検証、C1 production Web接続、C2、親の順で進める。
- I3 attempt-01は専用DB 3件がskipされたためpartial回収し、`_request-changes AWOP-09-05-C1-I3`後に`local-test-db`／`control-plane`でattempt-02へ再Dispatchした。専用DB Gateを確認するまでI2再Dispatch以降は保留する。
- I3 attempt-02はWorker Hostの`local-test-db`環境Profileが安全な接続元を解決できず、Codex exec前にblockedとなった。`_block`は行わず変更要求へ戻し、Coordinatorの専用DB実行で判明したIntegration fixture cleanup不備を修正するattempt-03を`none`／`control-plane`でDispatchした。

## Coordinator最終受入記録（2026-09-22、attempt-02）

- attempt-02の`completed` Reportを`_collect AWOP-09-05-C1`で回収し、変更9パスがC1のWeb Write Scope内に限定されていることを確認した。
- TaskDetailのIntegration Confirmationをproduction Dashboard Read／Write APIへ接続し、server-owned `expectedTaskVersion`、CSRF、最新Snapshot／Remote Commitのstale判定、Evidence必須、Map Change Approvalとの分離を確認した。
- Workerの`npm run typecheck`、focused Dashboard Test 26件（26 passed、0 failed、0 skipped）、targeted ESLint、`npm run build`、`git diff --check`を確認した。全体`npm run test`は既存のNodeNext alias／extensionless import設定問題で未通過だが、C1固有の検証ではなくPR CIへ引き継ぐ。
- C1の対象、受入条件、Validation Gate、実差分を突合し、`_accept AWOP-09-05-C1`で`DONE`へ遷移する。
