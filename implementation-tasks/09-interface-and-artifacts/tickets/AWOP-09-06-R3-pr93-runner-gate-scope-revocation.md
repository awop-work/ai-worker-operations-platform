# AWOP-09-06-R3: PR #93 Runner必須Gate・Queue scope分離・失効停止

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/09-interface-and-artifacts.md` 15.4、`requirements/10-deployment-and-quality.md` 18.1、`implementation-tasks/13-decisions/ACTION-MATRICES.md` §3
- 対応AC：親AWOP-09-06の二重許可、途中失効、Credential非記録
- 親チケット：AWOP-09-06
- 依存：AWOP-09-06-C1、AWOP-05-08-I1、PR #93レビュー指摘

## 目的

AI CLIの実Runner経路でProject Admin許可とRunner Owner許可を常に要求し、Provider許可のenvelopeをExecution Queueの認可scopeから分離する。実行中に現在のProject／Provider／Account／Policy Versionを再確認し、失効時はProcessを停止するとともに、Action Matrixどおりの永続状態遷移を本番Compositionから呼び出す。

## Write Scope

- `src/local-runner/task-execution.ts`
- `src/local-runner/execution-slots-queue.ts`（provider envelope分離のために必要な最小変更だけ）
- `src/local-runner/runner-task-ingress.ts`
- `src/local-runner/transport-session-contract.ts`
- `src/local-runner/transport-session-protocol.ts`
- `src/local-runner/transport-session.ts`（accepted commandからProvider envelopeを安全に運ぶ場合の最小変更だけ）
- `src/local-runner/main.ts`（必須Gate／失効State PortのProduction Composition配線が必要な場合だけ）
- `tests/unit/awop-09-06-runner-gate-scope-revocation.test.ts`
- `tests/integration/awop-09-06-runner-gate-scope-revocation.test.ts`
- `tests/integration/awop-05-08-runner-boundary-composition.test.ts`（実Runner Queue接続の回帰だけ）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-06-R3/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/control-server/**`、`prisma/**`、Provider Permission Repository／Audit Store、Secret Scanner、Artifact、Ticket状態、`implementation-tasks/README.md`、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。R2で追加されたServer-facing契約を利用する必要がある場合も、Local Runner側の既存Portへ最小限接続し、Server実装やSchemaを複製しない。Provider Token、Credential、環境値、ローカル絶対Pathは結果・Log・Test assertionへ出さない。

## Coordinator開始ゲート

- C1、AWOP-05-08-I1と、既存のRunnerExecutionSlotsQueue／TaskExecutionBoundary／RunnerTaskIngressの実経路を確認済み。
- R2とはWrite Scopeが分離される。R2のProject-scoped Snapshot形状を壊さず、R2のControl Server実装をLocal Runnerへ持ち込まない。
- AI CLIは「snapshotが無い」「Provider Permission Gateが無い」「失効Monitorまたは永続State Portが無い」のいずれも安全停止とし、既存呼出しとの後方互換を理由にoptional gateを残さない。

## 対象

- [x] AI CLIのprepare／executeで、Server-issued Policy SnapshotとRunner Provider Permission Gateの両方を必須化する。どちらか一方または両方が欠ける場合は`execution-authorization-denied`を返し、`start`／process spawn／Queue operation callbackを一度も呼ばない。Repository Commandの既存境界は変更しない。
- [x] Provider permission envelope（Project、Runner Owner、Provider、Adapter、Account、Snapshot／decision）は、`RunnerExecutionSlotsQueue`へ渡す厳密なExecution scope（Project、Repository、Task、Execution、record）と別構造にする。Queueの`parseScope()`へ余分なProvider fieldを通さず、実Queue＋Process起動までの許可経路で検証する。
- [x] 許可されたAI CLIだけが実RunnerのQueueを通ってProcessを起動でき、Project／Provider／Account／Version不一致、snapshot改ざん、Gate拒否ではProcess／channelを起動しない。許可／拒否の実Integrationでstart回数を検証する。
- [x] 実行中は固定Snapshotだけで判断せず、現在のProject／Provider／AccountとPolicy Versionを再読込して失効を検知する。失効または不一致ではAI CLI／Provider送信を停止し、同一Production Compositionから永続State Portをcaller-owned Transactionとして呼び出す。
- [x] 失効時の永続State Portは、Action Matrix §3に従いExecutionをinvalidateしLeaseをreleaseし、Claim／ReservationをretainしたままWAITINGへ遷移させる。停止済みProcessの古い結果を受け入れず、自動再開・Provider送信・完了扱いをしない。State mutation／Audit失敗時もfail-closedで部分成功を返さない。

## 対象外

- Project-scoped Permission Record、Audit EventのDB／Migration／Server Transaction（R2）
- Provider Account Credentialの保存・配布、Secret Scanner、Artifact送信
- 新しいOS隔離方式、外部Service、Release／Staging実機
- QueueのConcurrency仕様変更、Task／Lease／Claim／Reservationの別Ticketでの再実装

## 受け入れ条件

- [x] 実RunnerのAI CLI Integrationで、snapshot＋gate＋失効State Portが揃った許可ケースだけProcess startが1回となり、snapshot／gate／monitor／State Portのどれかを欠く・拒否するケースはProcess／Queue callbackが0回で`execution-authorization-denied`になる。
- [x] 実`RunnerExecutionSlotsQueue`へ渡るscopeにProvider permission fieldが混入せず、同じ入力のProvider envelopeはBoundary内でのみ検証される。Queueの既存scope拒否を回避するための任意field拡張や二重送信経路を追加しない。
- [x] 実行中のProvider revoke／Version mismatchでProcess groupが停止し、永続State Portがinvalidate Execution／release Lease／retain Claim＋Reservation／WAITINGを一つのTransactionとして記録する。結果・再送・自動Resumeが拒否され、Audit／State failureはRollbackされる。
- [x] Project A許可をProject Bへ使えず、Provider／Adapter／Account mismatchでも起動しない。停止・拒否結果にToken、Credential、環境値、コマンド、Path、PIDを含めない。

## 検証

- [x] Unit: snapshot／gate必須性、欠落・拒否・改ざん、Provider envelopeとQueue scopeの分離、start callback 0／1回、古い結果拒否。
- [x] Integration: 実`RunnerExecutionSlotsQueue`＋TaskExecutionBoundary＋Process fixtureで、許可／拒否、Queue scope strictness、Project／Provider／Version mismatch、実行中revokeのProcess停止と永続State／AuditのTransaction結果を確認する（非Skip）。
- [x] `RunnerTaskIngress`／Production Composition経由の失効Monitor配線を確認し、対象Typecheck／Lint、`git diff --check`を実行する。Repository全体Full CheckはIntegration Gate／PR CIへ委譲する。

## 実装メモ

既存の`TaskExecutionBoundary.stopTaskForProviderPermissionRevocation()`はProcess停止だけを担当しているため、呼出し側が永続状態を省略できない形へCompositionを改める。MonitorはSnapshotと現在Pair／Versionを再読込し、STOP_WAITING判定・停止・caller-owned Transactionを同じ実経路で行う。QueueにProvider fieldを追加してstrict parserを緩める実装は採用しない。
