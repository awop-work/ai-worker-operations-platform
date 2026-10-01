# AWOP-09-22-C3-D0: Workerの追加判断を受領元CLIへ届ける

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/04-workflow.md` §4、`requirements/05-local-runner.md` §8.7
- 対応AC：AWOP-09-22-C3のWorker部分結果・追加判断・許可待ち
- 親：AWOP-09-22-C3
- 依存：AWOP-09-22-C0、AWOP-09-22-C2
- 所有Repository：`awop-runner`

## 目的

Runnerの実Workerから生じた構造化された進捗・部分結果・追加判断を、受領元CLIのClaim／Sessionへ安全に結び付ける。C3 attempt 4の開始・終端通知だけでは追加判断を生成できない不足を補う。

## Write Scope

- `src/execution/`
- `src/runtime/`
- `src/security/vm-task-os-boundary.ts`
- `native/vm-task-host.swift`
- `tests/fixtures/awop-05-11-c6-vm-task-boundary/`
- `tests/unit/`
- `tests/integration/`

## 対象

- [x] 認証済みTask実行境界からWorkerの部分結果と追加判断の対象・理由・選択肢を構造化して受ける。未加工CLI出力から推測しない
- [x] Claim、Execution、Runner Binding、Sessionを照合し、既存`RunnerCliTaskNotification`の`WORKER_RESULT`または`DECISION_REQUEST`として耐久Journalへ記録・再送する
- [x] 追加判断が未回答、Session不在、Session失効の間は依存する実行とFinalizerを進めず、安全停止する。Runnerは許可を代行しない

## 対象外

- Control Serverの正式Task状態更新、Web表示、会話全文の転送、無人の許可

## 受け入れ条件

- [x] 実Worker境界から生じた部分結果・追加判断が、注入した完成済み通知ではなく製品Producer経由で両CLIの受領元Sessionへ届く
- [x] 不一致のTask／Session、再送、切断、未回答で重複実行や無承認の継続を起こさない
- [x] Prompt等の必要な情報だけをCLIへ渡し、Raw Logや秘密値をControl Serverへ送らない

## 検証

- [x] Local stubの実Worker入力から両CLIの通知・拒否・再送・安全停止を確認する。認証済みCLI実接続E2Eは親AWOP-09-22の最終Gateで実施する
- [x] Typecheck、対象Test、Build、`git diff --check`

## Coordinator Review（readiness 2026-09-30）

C0／C2はDONE。C3 attempt 4のRunner Journal・CLI Session投影はGroup Branchにあり、C3のactive attemptはない。現行Protocolに`RunnerCliTaskNotification` Schemaがあるため、まずRunner所有のWorker境界から通知内容を構成する。別Repository契約に不足が判明した場合は具体的な型・Producer・ConsumerをReportし、推測値で通知を作らない。Runnerの共有Write Scopeは本Ticketに予約する。

## Coordinator Review（attempt 1・2026-09-30）

Reportを確認しcollect済み。構造化入力のParser、実行Lifecycleの購読口、JournalへのConsumerは追加された。一方、`subscribeTaskWorkerEvents`は製品Source内で宣言・呼出のみで、通常の`vm-task-os-boundary.ts`に実装がない。LifecycleはHook不在時に何も購読せず戻るため、実Workerからの部分結果・追加判断はまだ届かない。追加Integration Testも独自の`workerBoundary.emit`から直接`state.publishWorkerEvent`を呼び、実行境界を通っていない。

既存ACの不足を修正するため、実VM境界・Native Hostとその局所FixtureにWrite Scopeを拡張する。通常起動で使う認証済み構造化Channelを接続し、Task実行LifecycleからJournalまでを通す局所Testを追加する。Raw stdoutの推測や安全境界の迂回は行わない。署名済みGuest等に変更が必要な場合は、既存の引渡しArtifactと生成手順を確認し、欠けている実体を具体的に報告する。認証済みCLI実接続E2Eは引き続き親の最終Gateに集約する。

## Coordinator Review（attempt 2・2026-09-30）

Report回収後、Native Hostの認証済みGuestイベント検査と専用FDへの転送、通常VM HostのIdentity照合と購読、Task Lifecycleの順序付き配送・判断待ち停止、製品ProducerからJournalへの接続を確認した。局所IntegrationはVM Host stubからRunner ingressとTask実行Lifecycleを通し、Codex／Claude Code双方のClaimへの部分結果・追加判断、重複抑止、未回答時の停止を確認している。

Coordinatorが対象4ファイルのTestを実行し、12件成功・失敗0・skip0。Native HostのSwift compileを含む。WorkerのTypecheck／Test compile／Build成功Reportと実差分の`git diff --check`も確認。全体Testの既知のsandbox loopback EPERMは対象経路の失敗ではない。実Guest配布物と認証済み両CLIによる実接続は親最終Gateで確認する。Control Serverの正式WAITING反映はC3-D1の担当で、C3本体と親は未完了。
