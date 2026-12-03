# AWOP-09-07: 招待メールAdapterと送信境界

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.5
- 対応AC：AC-20、AC-21
- 依存：AWOP-02-05、AWOP-02-06

## 目的

Project情報を漏らさず、招待に必要な情報だけをメール配信サービスへ渡す。

## 対象

- [x] 宛先、招待URL、Token、確認Codeの送信Payloadを定義する
- [x] TokenとCodeをLogから伏せる
- [x] 送信失敗と再送をInvite状態から分離して記録する

## 対象外

- メール配信事業者との契約
- Project名を含む通知メール

## Write Scope

- `src/control-server/invite/invite-lifecycle.ts`
- `tests/unit/invite-lifecycle.test.ts`
- `tests/integration/awop-09-07-invite-mail-adapter.test.ts`
- `tests/integration/awop-02-05-invite-lifecycle.test.ts`（必須Recorderの注入更新のみ）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-07/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のInvite永続化Schema、API Route、外部メール事業者との接続設定、Project情報のPayload、Ticket statusは変更しない。既存の狭いMail Adapter境界を利用し、Fake Adapterで送信・失敗・再送を検証する。

## 受け入れ条件

- [x] PayloadへProject名とProject内データを含めない
- [x] 再送で古い確認Codeを有効に戻さない
- [x] 外部接続前に事業者、宛先、送信項目の承認を得る

## 検証

- [x] Fake AdapterによるPayload Test
- [x] LogのSecret非記録Test
- [x] 送信失敗と再送Test

## 実装メモ

初期リリースで必要な送信操作だけを持つ小さなAdapterにする。

## B-01反映

- B-01 Revision 1は`APPROVED`。招待URLは`https://awop.app`配下で生成し、TLSのDomainは`awop.app`とする。
- 招待メールでService名を表示する場合は`AWOP`、正式展開名は`AI Worker Operations Platform`を使う。Project名とProject内データは引き続き含めない。
- 承認Evidenceは`implementation-tasks/13-decisions/tickets/AWOP-13-13-b01-service-domain-decision.md`と`implementation-tasks/13-decisions/open-decisions.md`のB-01承認履歴を参照する。

## レビュー再開記録

PR #66のレビューで、Mail Delivery Recorderが任意かつ記録失敗を握り潰すため、Provider送信の成功・失敗履歴を失い得る指摘を受けた。要件09 §15.5の狭いPayload境界と§16.1の送信失敗・再試行を含む監査記録を満たすよう、Recorder未設定と記録失敗を成功扱いにしない境界、および再送時の重複を制御するTestを追加する。

レビュー再修正では、Recorderを実行時だけでなく`InviteLifecycleOptions`の型契約でも必須化する。これに伴う既存AWOP-02-05統合HarnessのRecorder注入更新は、構成確認のためのTest変更に限る。

## Coordinator受入記録

- 2026-09-01: `InviteLifecycleOptions.mailDeliveryRecorder`を型・Runtimeの双方で必須化し、記録失敗をMail失敗として返すfail-closed境界と、同一素材の再送時にProvider送信を重複させないLifecycle内制御を確認した。
- Payload／Delivery記録／ErrorにProject情報とToken・確認Codeの平文を含めないこと、古い確認Codeを再有効化しないことをUnit／Fake Adapter Testで確認した。
- AWOP-02-05既存統合HarnessへTest用Recorderを注入し、対象Typecheck、Unit 13件、Fake Adapter Integration 3件、AWOP-02-05 smoke 1件、対象Lint、`git diff --check`が成功した。専用`awop_test` 10件はIntegration Gate／PR CIへ委譲し、外部Provider接続は対象外として実施していない。

## 再レビュー修正記録

2026-09-01 UTCのPR #66再レビューで、`sendConfirmationCode()`が呼び出し側の`recipientEmail`を信頼して送信できること、送信済み状態とLockが`InviteLifecycle`インスタンス内のMemoryだけでProcess再起動・複数Instanceを越えていないこと、必須Recorder変更を含むAWOP-02-05専用DB統合10件が未実行であることが指摘された。これは`requirements/02-project-access.md` §4.2の招待先EmailへのCode送信、AWOP-02-06-D0のInvite／Canonical Emailを含むDigest Context、`requirements/09-interface-and-artifacts.md` §15.5／§16.1の狭いPayload・送信失敗と再試行の記録に反するため、修正が必要である。なお、Process再起動／複数Instanceを越えるProvider冪等性は現行要件および元のAWOP-09-07 ACに明示されていないため、このTicketの必須条件とはしない。

## 再レビュー修正Scope（旧記録）

> 2026-09-01の再レビューで、下記のうちProviderへ追加metadataを渡す方針は`requirements/09-interface-and-artifacts.md` §15.5の許可リストに反すると確認された。cross-restart／multi-instanceのProvider重複送信防止は現行要件および元のAWOP-09-07 ACに明示されていないため、このTicketの必須Scopeから外し、将来必要になった場合は要件またはDecisionを先に改訂したうえで別Ticket化する。現在の有効な修正Scopeは、宛先Binding、必須Recorder、狭いProvider Payload、および既存のIntegration／CI確認である。

- `sendConfirmationCode`の宛先は呼び出し側の任意Emailを採用せず、Server-owned Invite RecordまたはAWOP-02-06で承認済みのOpaqueなDelivery ContextからCanonical Emailを解決する。Invite ID／Codeと宛先の不一致を拒否し、Providerへ渡さない
- （撤回）Process再起動、複数Instance競合、Recorder失敗後のRetryでもProvider二重送信を防ぐため、ProviderへStable Idempotency Keyを渡す。これは現行要件§15.5の許可リスト外となるため採用しない
- 既存AWOP-02-05専用DB Integration 10件を明示opt-inで実行し、Skipを成功扱いにしない
- `origin/main`（`17d379f`）を最終PR Branchへ統合し、統合後SnapshotでBuild／Lint／Typecheck／Unit Testを再確認する。Developer ID署名、Notarization、Staging環境はこの開発時点の受入条件に含めない

## 再レビュー修正受け入れ条件

- [x] Server-owned Invite／承認済みDelivery Contextからのみ確認CodeのCanonical Emailを決定し、任意の別宛先ではProvider送信0件で安全に拒否する
- [x] Provider境界へ`idempotencyKey`などの追加metadataを渡さず、招待先メールアドレス、招待URL、招待Token、確認コードだけを送信する
- [x] 再送で古い確認Codeを再有効化せず、Payload／Log／Delivery記録／ErrorにProject情報とToken・Code平文を含めない
- [x] AWOP-02-05専用DB Integration 10件を失敗0、Skip0で実行し、Recorder変更による既存経路の回帰がない
- [x] `origin/main`統合後のBuild／Lint／Typecheck／Unit Testと`git diff --check`が成功する

## 再レビュー修正検証

- [x] 対象Unit／Fake Adapter Integrationで宛先Binding、許可Payload境界、Provider成功後Recorder失敗を検証する
- [x] AWOP-02-05専用DB Integration 10件を明示opt-inで実行し、Fixture Cleanupを確認する
- [x] 対象Typecheck、対象Lint、`git diff --check`を実行する

## Coordinator再レビュー確認（旧記録・現在は受入保留）

attempt-05の実差分とSummaryを確認した。`sendConfirmationCode()`はProjectContextでServer-owned Inviteを読み、Canonical Emailと任意Claimの不一致をProvider送信前に拒否する点は確認できた。一方、ProviderへStable Idempotency Keyを渡す契約が要件§15.5の許可Payload境界に反するため、この時点の受入記録は保留とする。

Coordinatorは専用loopback `awop_test`をresetしてMigrationを適用し、`RUN_DATABASE_INTEGRATION=1`でAWOP-02-05 Integration 11件（process-owned smoke 1件、専用DB 10件）を実行した。失敗0、Skip0、Fixture Cleanup完了を確認した。`origin/main`（`17d379f`）統合後の最終Snapshotで、Node 24.14.0による`npm run check`を実行し、Build／Lint／Typecheck／Unit Testは成功した。Unit Testは401件中331件成功、失敗0、Skip70で、Web Buildも成功した。初回の全体Testで検出された過去の未追跡`dist`生成物によるModule解決エラーは、CleanなCompiled Outputで再実行して解消を確認した。最終`git diff --check`も成功した。

attempt-06の`completed` Reportと新規Summaryを確認した。当時の実装／Test差分はWrite Scope内で、対象Typecheck、対象Lint、Unit 15件、Fake Adapter Integration 5件、`git diff --check`が成功していた。ただしProvider追加metadataの除去と、その後のPayload境界再検証が未完了だった。

## Coordinator再レビュー確認（attempt-08）

attempt-08の`completed` Reportと実差分を確認した。`InviteMailDeliveryOptions`、`idempotencyKey`生成、Provider呼出しの第2引数を削除し、招待メールは宛先・招待URL・招待Token、確認Codeメールは宛先・確認Codeだけを単一Payloadで渡す契約になっている。Server-owned InviteによるCanonical Emailの宛先Binding、必須Recorder、記録失敗のfail-closed境界、古い確認Codeを再有効化しない経路は維持されている。

Workerの対象Typecheck 2件、対象Lint、Unit 14件、Fake Adapter Integration 4件、`git diff --check`は成功した。追加metadataを渡さない許可Payload境界をUnit／Fake Adapter Integrationで確認した。AWOP-02-05専用DB Integration 10件とRepository全体Gateは、既存のCoordinator確認およびPR CIへ委譲する。
