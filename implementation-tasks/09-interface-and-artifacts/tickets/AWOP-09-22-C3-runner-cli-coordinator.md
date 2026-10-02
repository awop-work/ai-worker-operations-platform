# AWOP-09-22-C3: CLI CoordinatorへWorker結果と判断要求を返す

- 状態：DONE

Coordinator接続確認（2026-09-30）：C3-D1の受信側完成後、RunnerがJournalの追加判断待ち・Session不在を認証済みExecution EventとしてControl Serverへ送る製品経路を確認する。現在のRunnerではCLI Journalへの保存はあるが、`eventKind: WAITING`の送信箇所を確認できていない。この接続不足は既存C3の正式状態投影ACに含まれ、C3-D1だけで本Ticketを完了にしない。
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md`、`05-local-runner.md`、`09-interface-and-artifacts.md`
- 対応AC：AC-02、AC-13、AWOP-09-22の該当受け入れ条件
- 親：AWOP-09-22
- 依存：AWOP-09-22-C2
- 所有Repository：`awop-runner`

不足する実Producerと正式WAITING受信は、非重複の追補[AWOP-09-22-C3-D0](./AWOP-09-22-C3-D0-runner-worker-decision-source.md)（Runner）／[AWOP-09-22-C3-D1](./AWOP-09-22-C3-D1-control-cli-waiting-state.md)（Control Plane）で扱う。両追補と本TicketのACを確認してから受け入れる。

## 目的

Taskを受領したCLI SessionでWorker結果と追加判断を扱い、利用者がRunnerの作業を対話で継続できるようにする。

## Write Scope

- `src/runtime/`
- `src/workflow/`
- `src/execution/runner-task-ingress-contract.ts`
- `src/execution/runner-task-ingress.ts`
- `tests/unit/`
- `tests/integration/`

## 対象

- [x] CLIで受領したTaskのWorker進捗、部分結果、完了、追加判断要求を受領元の対話Sessionへ返す
- [x] 利用者の追加許可が必要なら対象・理由をCLIで示し、未回答中は依存する作業を止める。Runnerは許可を代行しない
- [x] Task Assigneeが同じCLIから手動Finalizerを開始し、既存の検証・Commit・Push・Draft PRの順序と安全停止を使う
- [x] Session切断・再接続・再送時に実行と結果を照合し、正式状態をControl Planeへ反映する

## 対象外

- 無人での追加許可、WebへのRaw Log／未加工Session出力、Force Push／自動Merge

## 受け入れ条件

- [x] Codex CLIとClaude Codeの両方でWorker結果に基づき対話を続けられる
- [x] 許可待ち・Session不在では追加操作を進めず、Webにも安全な待機理由を表示できる
- [x] 手動FinalizerはWebと同じ権限・操作ID・検証Snapshot・順序を守る

## 検証

- [x] Local stubで両CLIのWorker結果・許可待ち・再送・切断・FinalizerのIntegrationを確認する。認証済み両CLIの実接続E2Eは親AWOP-09-22の最終統合Gateでまとめて実施する
- [x] Typecheck、Lint、Build

## Coordinator Review（readiness 2026-09-30）

依存するC2はDONE。受領したTaskのWorker結果、利用者の追加許可、手動Finalizer、Session切断・再送の範囲を既存Runner経路に限定する。両CLIの局所Integrationを本Ticketで確認し、認証済み実接続E2EとProtocolの公開・依存固定は親AWOP-09-22の最終Gateで扱う。Runner Group Branchは`coordination/awop-09-21-implementation`で、C2のWrite Scopeは解放済み。Lint scriptが存在しない場合は未実施としてReportに明記する。

## Coordinator Review（attempt 1）

completed Reportを回収した。`cli-task-coordinator.ts`の通知束縛、判断待ち停止、再送、Session照合とTask-bound Finalizer、局所21件、Typecheck、Test compile、Build、差分検査は確認した。ただし`createRunnerCliTaskCoordinator`の呼出しは対象Test以外に存在せず、通常のRunner起動経路ではClaim結果・Worker通知・WAITING状態に接続されていない。`runRunnerShell`の通常起動では`taskFinalizer`が渡されず、`task finalize`は処理先不在で失敗する。局所Stubの成立だけでは「受領したCLI Sessionへ結果を返す」「同じCLIから手動Finalizerを開始する」を満たさないため、IN_PROGRESSを維持する。同じTicketで既存のClaim・通知・Finalizer経路へ本番Compositionを接続し、そのCompositionを通る局所Integrationで両CLIと拒否系を確認する。認証済み実接続E2Eは親Gateに残す。

## Coordinator Review（attempt 2）

completed Reportを回収した。`runRunnerShell`へCoordinator Store、通知Source、Waiting、Finalizerの注入口を追加し、注入した局所Stubで両CLIのClaim→通知→Finalizerを確認した。Typecheck、Test compile、対象14件、Build、差分検査は成功。しかし実Process入口は依然`runRunnerShell()`を無引数で呼ぶ。追加したStore／通知Source／Waiting／Finalizerの具体的Producerは製品Sourceに存在せず、別Processとなる受領・Finalizer呼出し間のClaim／Session状態も保持されない。`task finalize`の通常起動とWorker結果・判断要求の配送は成立していない。注入口のTestを本番経路のEvidenceとして受け入れず、IN_PROGRESSを維持する。既存Runner Host／Task ingress・Finalizer経路へ具体的に接続し、起動入口からの局所Integrationで確認する。必要な契約が別Repositoryに欠けるなら、不足する入力と責務を特定して返す。

## Coordinator Review（attempt 3）

partial Reportを回収した。通常のRunner ShellでClaim／Sessionをファイルへ保存し、Installed HostのTask ingress結果をJournalへ供給して別Processで再送する経路、Finalizerへの橋渡し、両CLIの局所Test 12件を確認した。ただし製品Sourceに`DECISION_REQUEST`の生成元がなく、対象Testは注入した通知だけを使う。Workerの進捗・部分結果をCLIへ送る生成元と、判断待ち・Session不在をControl Serverの正式Task状態へ送る経路も未確認である。`TaskExecutionResult`の終端状態を`WORKER_RESULT`へ変換するだけではTicketの対象とACを満たさない。Protocolには既に通知Schemaがあるため、別Repository契約の追加を前提にせず、既存のWorker／Task結果とRunner Transportから必要な通知・安全なWAITING反映を接続する。現行Contractでは入力を表現できない場合は、その具体的な型・Producer・ConsumerをReportへ示す。認証済み両CLIの実接続E2Eは親の最終Gateに残す。

## Coordinator Review（attempt 4）

partial Reportを回収した。実Task ingressの開始Projectionから`PROGRESS`を作り、終端結果と同じJournalで再送する実差分を確認した。Typecheck、Test compile、対象12件、Build、差分検査は成功。全体`npm test`のsandbox `EPERM` 1件は対象外と分離した。`DECISION_REQUEST`のkind／prompt／choicesを作るWorker側の構造化Producerはなく、`TaskExecutionResult`にも該当情報はない。`sendEvent`の受信側はExecution Eventを記録するがTaskのWAITINGと理由を更新しない。CLIの待機を正式状態へ反映するControl Plane側の変更も必要である。局所通知Schemaだけでは受入条件を満たさないためIN_PROGRESSを維持し、Runner側の構造化通知ProducerとControl Plane側の正式WAITING受信を非重複の正式追補へ分ける。認証済み実接続E2Eは親Gateに残す。

## Coordinator Handoff（正式WAITING送信の接続）

C3-D0はDONE。C3-D1の認証済み受信側Sourceは完成し、専用DBの越境・失効・重複改変・競争・未回答再開拒否が成功。残るretryは正常CaseのsafeSummary期待値だけで、Control Plane固有Testを修正中である。C2の依存DONE、Runner Scope予約なし。既存固定WireのWAITING EventとC3-D1のUSER_DECISION_REQUIRED／CLI_SESSION_UNAVAILABLE／CLI_SESSION_STALE／NOTIFICATION_DELIVERY_FAILEDを使い、通常Runner起動・CLI Journalの待機状態から認証済みTask／Execution／Session／Generation／Operation IDでControl Serverへ送る製品経路を接続する。追加公開Contractや新機能を作らない。両CLIの通常Compositionで待機通知・再送・切断・未回答Finalizer拒否を局所Integrationへまとめ、任意Port注入だけを本番接続のEvidenceにしない。送信失敗時に待機保存と通知を失わず、Runnerが利用者の許可を代行しない。Control Plane Sourceには触れず、実接続E2Eと公開依存pinは親最終Gateへ残す。

## Coordinator Scope確認（attempt 5）

ReportのTask ingress接続2ファイルが既存Write Scopeに含まれず回収で拒否された。Worker Eventへ信頼済みRepository IDを渡し認証済みWAITING送信を接続する変更は既存C3 AC内であり、新機能ではない。Runnerに他Active attemptがなく、既存C3-D0差分を保持していることを確認し、該当2 Pathだけを正式Scopeへ追加して回収する。

## Coordinator Review（attempt 5）

partial Reportを回収。追加判断をJournalへ保存後に認証済みWAITING Eventを送信し、送信失敗でも停止状態を保持して再送する経路を確認。Coordinatorの対象Test13件成功・失敗0・skip0。C3-D1は専用DB5件成功でDONEであり、受信側は外部Blockerではない。認証済みCLI実接続E2Eは親最終Gateへ残し、子の受入待ち理由としない。残る接続を一括で確認・修正する。通常runRunnerShellはcreateRunnerCliTaskCoordinatorStateをcontrolEventTransportなしで生成し、CLI側setWaitingのSession不在／失効はJournal保存だけになる。Installed Hostの再送は起動時だけで、既に起動中のHostへ別Processの待機変更が通知される経路を確認できない。安全な認証済みSessionによる既存Transportへ接続し、Session不在／失効／配送失敗の待機を送信または安全に再送する製品経路を確認する。Port注入だけでなく通常起動Compositionの局所Integrationで両CLIと否定系をまとめる。送信確認なしを成功とせず、許可を代行しない。

## Coordinator Review（最終受入・attempt 6）

起動中Installed HostへWAITING再送Loopを接続し、別ProcessのJournal保存を認証済みTransportから配送する実差分を確認した。成功送信の永続ID／Process内冪等化、失敗時Journal保持と再送、通常Shellの両CLI Compositionを確認。CoordinatorのIntegration10件＋Unit5件が成功、失敗0・skip0。先行D0の実Worker境界4件、D1の正式状態DB5件、WorkerのTypecheck／Compile／Build成功を合わせてACを確認。Lint scriptはRepositoryにないため未実施。認証済み実CLIとWebの代表E2Eは親最終Gateへ残す。

## Runner PR #43 レビュー追補（2026-10-02）

Process間lost updateとFinalizer終端結果の残留は、[C3-R1](./AWOP-09-22-C3-R1-runner-durable-coordinator-review.md)で修正する。完了済み本Ticketの範囲を再開せず、追補の局所検証・最終Head CI・再レビューを別に確認する。
