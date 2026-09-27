# AWOP-09-19-C11-D1-R1: Runner本番Finalizer Session接続

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[04](../../../requirements/04-workflow.md) 7.7、[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親：AWOP-09-19-C11
- 依存：AWOP-09-19-C11-D0-R1、AWOP-09-19-C11-D1
- 所有Repository：`awop-runner`

## Dispatch準備

AWOP-09-19-C11-D0-R1とD1は`DONE`。Runner targetのGroup Branchは`coordination/awop-09-19-ui-review-followup`で、D1の受入済みFinalizer／Transport実装は既存差分として保持する。今回のWrite ScopeはD1の`src/finalizer/`／`src/transport/`と分離され、専用DB・外部Git接続は不要なため`none`／`runner`でREADY。Worker-1 attempt-01へdispatch済み。

## 目的

D1 Finalizerを登録済みRunnerのinstalled Production serviceへ接続し、認証済みSessionで受け取ったControl Plane commandをTask WorktreeとOperation Journalへ束縛して実行・再送する。

## Write Scope

- `main.ts`
- `remote-cancel-http.ts`
- `remote-cancel-production-host.ts`
- `runner-task-ingress.ts`
- `tests/integration/awop-09-19-c11-finalizer-production-session.test.ts`
- `tests/unit/awop-09-19-c11-finalizer-production-session.test.ts`

## 対象

- [x] 登録済みRunnerの実service／Task hostがFinalizer commandをclaimし、D1の`createRunnerFinalizerTransport`と実際にTaskを所有するWorktree lifecycleへ渡す
- [x] Commandは現在のRunner／Session／Restore Generation、Task Worktree、Project／Repository scopeを照合してから実行する
- [x] Finalizer ResultをControl Planeへ送信し、Journalの送信済み記録はDelivery受理後だけに更新する。送信失敗や再接続では同じResultを再送する
- [x] Runnerは認証済みSession経由で受け取ったFinalizer commandだけを実行し、未構成の直接起動は既存どおりfail-closedにする

## 対象外

- Control PlaneのCommand Queue／設定判定／権限判定、D0 Protocol契約
- 新しいTask実行境界、Force Push、自動Merge、外部GitHubへのTest書込み

## 受け入れ条件

- [x] Production Task serviceがD1 Finalizer Transportを構成し、Fake境界TestでClaim→Journal実行→Result Deliveryを確認できる
- [x] Session／Restore Generation／Project／Task／Execution不一致を拒否し、外部Git書込みを発生させない
- [x] Result Delivery失敗後の再接続で同じOperation Resultを安全に再送し、二重Commit／Push／Draft PRを行わない
- [x] Workerの標準Typecheck、対象Test、`git diff --check`が通る

## 検証

- [x] Production Task serviceのIntegration TestとSession／Journalの否定系
- [x] `npm run typecheck`、対象Test、`git diff --check`

## 実装メモ

既存のTask Worktree Lifecycle、Operation Journal、認証済みRunner SessionとD1 Transportを使う。Control PlaneがVerifier／Evaluatorの受入後に発行したCommandだけを実行する。未構成時の安全停止や、直接起動のdisabled状態を緩めない。

## Coordinator Review

Attempt-01のReportと実差分を確認した。Runnerの型検査・312件Test・専用Production Session Integration Test 1件・`git diff --check`は成功し、変更PathもWrite Scope内である。一方、`claimFinalizer`とHTTP `sendFinalizerResult`は`remote-cancel-http.ts`で定義されているだけで、本番コードに呼び出し元がない。Production ingressは汎用`transport.sendResult`の成功だけでJournalを通知済みにするため、C11-D0-R1のDelivery Responseが`ACCEPTED`／`DUPLICATE`になったことを確認できず、再送可能な状態を安全に閉じられない。Control Planeのclaim／delivery Routeとinstalled Runner serviceの接続を追加し、Delivery受理後だけJournalを通知済みに更新すること。Production Integration Testでclaim→Journal実行→Delivery response受理を通し、Delivery拒否／失敗時にJournalが未通知のまま同一Resultを再送することを確認するまで受け入れない。

Attempt-02のReportを回収し、Production serviceから`createRunnerFinalizerProductionLoop`／D1 Finalizer Transportへclaimを流し、同じJournalを使うTask Worktree FinalizerとDelivery HTTP Clientへ接続する実差分を確認した。Resultの`ACCEPTED`／`DUPLICATE`を確認するまで通知済みにせず、拒否後も同じResultを再送しCommitを重複実行しないことをIntegration Testで確認した。Session／Restore Generation／Project／Task／Execution不一致の拒否、直接起動のfail-closedもTestで確認した。Worker ReportのTypecheck、312 Unit Test、39 Integration Test、`git diff --check`に加え、Coordinatorが`npm run typecheck`、Compile済み対象Test 7/7、`git diff --check`を再実行して通過したため受け入れた。
