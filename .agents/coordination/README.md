# Development Agent Coordination

AWOPのローカル開発支援。仕様RepositoryにCoordinatorと共通手順を置き、製品のRuntime Sourceは各所有Repositoryで変更する。製品の本番Task／Execution仕様とは分離する。

## 利用者の入口

このRepositoryで実行する。

```sh
npm run agents -- start
npm run agents -- status
npm run agents -- stop
```

起動後はCoordinatorへ自然言語で依頼する。内部のTicket更新・Dispatch・回収を利用者が手作業で操作する必要はない。Sessionの起動・停止は利用者が行い、稼働中のCoordinator／Worker pane自身から全体を停止しない。

Coordinatorは1体、固定Worker Hostは3体。一つのHostは割り当てられたattemptごとに `codex exec` を起動する。Worker model／effortの実装上の正本は[reasoning-routing.ts](../../scripts/agents/reasoning-routing.ts)であり、文書へclassifierを複製しない。

## 正本と読む場所

| 内容 | 正本／入口 |
| --- | --- |
| Goal、AC、依存、Write Scope、進捗 | [正式Ticketと規約](../../implementation-tasks/README.md) |
| Coordinatorの判断と継続 | [Coordinator Role](coordinator.md) |
| Workerの作業境界と返却 | [Worker Role](worker.md) |
| Task別の共通手順 | [Workflow Router](workflows.md) |
| READY・受入・retry・親子集約 | [Ticket Lifecycle](references/ticket-lifecycle.md) |
| 局所検証と統合回帰 | [Validation Ownership](../skills/awop-ticket-delivery/references/validation-ownership.md) |
| 永続Summary | [Summary規約](../../implementation-tasks/summaries/README.md) |

正式Ticket Markdownを実行単位とし、同内容のTask JSONを作らない。ToolingがTicketから組み立てる内部オブジェクトは、別の手書き正本ではない。

## 実行先Repository

| key | Repository | 既定Checkout | Override |
| --- | --- | --- | --- |
| `spec` | `ai-worker-operations-platform` | 現在のWorktree | なし |
| `control-plane` | `awop-control-plane` | `../awop-control-plane` | `AWOP_CONTROL_PLANE_REPO` |
| `web` | `awop-web` | `../awop-web` | `AWOP_WEB_REPO` |
| `runner` | `awop-runner` | `../awop-runner` | `AWOP_RUNNER_REPO` |
| `protocol` | `awop-protocol` | `../awop-protocol` | `AWOP_PROTOCOL_REPO` |

Runtime実装をDispatchする仕様Repositoryは作業Branchに置く。ToolingはRuntime配下の `repositories/<key>` に、同名BranchのSession Worktreeを作成・再利用する。通常Checkoutは切り替えない。同一Repositoryの並行TicketはこのWorktreeを共有し、Write Scopeの競合を拒否する。

所有先が一意に判定できない場合は、CoordinatorがTicketをRepository単位に分割するか、Dispatchの第3引数で所有先を指定する。Runtime Sourceを仕様Repositoryへコピーして解消しない。

WorkerのCWDはこのSession Worktree。Hostが正式Ticket・適用要件・中央Workerルール・共通Workflow入口を参照先として渡し、実行先の `AGENTS.md` と専門Skillを併用する。中央の指示が別Git rootへ自動継承されるとは扱わない。

## Reportとattempt

| Outcome | 意味 |
| --- | --- |
| `completed` | Worker担当範囲と局所検証が完了。受入はCoordinatorが判断 |
| `partial` | 有効な成果があり、同じTicketで継続可能 |
| `blocked` | Workerが具体的な前提不足を検出。TicketのBLOCKED判定はCoordinator |
| `exec_error` | Codex／Host／structured outputの実行事故。Hostだけが生成 |

WorkerはHost提供のoutput schemaに従う。手書きのReport JSON Templateは使用しない。Schemaの正本は[buildWorkerResultSchema](../../scripts/agents/worker-host.ts)、回収の正本は[coordination.ts](../../scripts/agents/coordination.ts)。

Hostが `_begin`、結果artifact保存、ready通知を行う。Coordinatorがartifactと実差分を確認して `_collect` すると、Reportを取り込み、Summaryを生成し、attemptを `REVIEW`、Workerを `IDLE` にする。Worker自身はこれらの内部Commandを実行しない。

Runtime phaseの `ASSIGNED / RUNNING / REVIEW / CLOSED` はattemptの状態であり、正式Ticketの進捗ではない。Worker解放後も未受入TicketのWrite Scope予約を無視しない。

## Coordinatorの内部Command

```sh
npm run agents -- _ready <ticket.md>
npm run agents -- _dispatch <ticket.md> [none|local-test-db] [spec|control-plane|web|runner|protocol]
npm run agents -- _collect <ticket-id>
npm run agents -- _accept <ticket-id>
npm run agents -- _request-changes <ticket-id> <note>
npm run agents -- _block <ticket-id> <reason>
npm run agents -- _cancel <ticket-id> <note>
```

`_accept` は実差分・AC・必要Evidenceの確認後だけ行う。初回DispatchはREADY、retryは継続可能なIN_PROGRESSを使う。操作ごとの再承認は要求せず、依頼のScopeと未承認Gateを守る。

## Jev reasoning shadow

TypeSafe公式SkillはRepositoryへvendorせず、各開発環境へローカルインストールして使う。Codex向けproject-local installは次で行う。

```sh
npx skills add typesafe-ai/skills --skill typesafe-ai --agent codex -y
```

更新はローカル環境で次を実行する。

```sh
npx skills update typesafe-ai -p -y
```

このインストールで生成される`.agents/skills/typesafe-ai/`と`skills-lock.json`はローカル環境用であり、このRepositoryの正本には含めない。

開発用reasoning routingは、TypeSafe Jevとの比較をShadow Modeで計測できる。Shadow Modeは既定で無効であり、Jevの結果はWorkerへ渡すreasoning effort、Ticket状態、Dispatch可否を変更しない。Jev APIの失敗、timeout、未設定も通常のDispatchを失敗させない。

有効化する場合はAgent Sessionを起動する前に次を設定する。

```sh
export AWOP_JEV_SHADOW=1
export TYPESAFE_API_KEY="<local secret>"
npm run agents -- start
```

`TYPESAFE_API_KEY` はRepository、Ticket、Report、Artifactへ保存しない。Session起動時にCoordinator paneではTypeSafe／Jev用環境値をunsetする。SecretはPhase 1のShadow requestを行う固定Worker Hostと、Coordinator専用の非LLM Jev decision helperだけが保持する。Worker Hostが起動する`codex exec`とCoordination／D3 subprocessにはsafe environmentだけを渡し、このKeyをLLM processやその他の子processへ転送しない。

任意設定は次のとおり。

- `AWOP_JEV_TIMEOUT_MS`: 1 requestのtimeout。既定`2000`ms、100〜10000msへclampする。
- `AWOP_JEV_RETRY_COUNT`: TypeSafe requestの一時的な接続エラー、および429/502/503/504に対する追加retry回数。既定`1`、`0`〜`2`。追加retryは最大2回まで。認証エラー、DNSの恒久的失敗、TLS検証失敗、不正JSONではretryしない。
- `AWOP_JEV_CANARY`: `1`でreasoning effort canaryを有効化する。既定は無効。
- `AWOP_JEV_CANARY_MIN_CONFIDENCE`: canary適用に必要なJev confidence。既定`0.80`、0.50〜1.00へclampする。
- `TYPESAFE_DEFAULT_MODEL`: Jev model。未指定時は`jev-latest`。
- `TYPESAFE_BASE_URL`: TypeSafe API root。未指定時は`https://api.typesafe.ai`。

Jevへ送るStateは、正式Ticketから作成したTask DefinitionのGoal、受け入れ条件、依存、Validation、Constraint、正規化済みRead／Write Scope、Environment Profileに限定する。Source code本文、Raw Log、Credential、ローカル絶対Pathは送信しない。

結果は`implementation-tasks/runtime/jev-shadow/<ticket-id>/attempt-XX.json`へ保存する。記録するのは現行heuristicのreasoning effort、Jevのchoice／confidence／probabilities、実際のmodel、input／output token数、latency、入力hashに加え、Worker ID、retry回数、Worker実行開始／終了時刻、実行時間、Worker result、Codexが実際に起動したか、実際のmodel／reasoning effort、Coordinatorの最終判断（accepted／changes_requested／blocked／canceled）と判断時刻である。API KeyとRaw API responseは保存しない。これにより同一attemptでheuristic、Jev判断、実行結果、Coordinator判断を比較できる。

### Reasoning effort canary

`AWOP_JEV_CANARY=1` の場合だけ、Phase 1で観測した `heuristic=max / Jev=high` を限定的に実行へ反映する。canaryは次をすべて満たす初回attemptだけに適用する。

- Shadow Modeが有効でJev responseが成功している。
- persisted heuristicが`max`。
- Jev choiceが`high`。
- Jev confidenceが`AWOP_JEV_CANARY_MIN_CONFIDENCE`以上。
- production／deploy／release／irreversible／destructive／credential／secret／keychain等の明示的hard-max境界に該当しない。
- attemptが1である。

適用時はCodexだけを`high`で実行し、persisted heuristic metadataは`max`のまま保持する。attempt 2以降はcanaryを適用せず従来heuristicへ戻す。Artifactの`canary`に適用可否・理由・threshold・選択effortを記録し、`execution.actual_reasoning_effort`とWorker result／duration／Coordinator decisionを使って結果を比較する。

### CoordinatorからのJev判断

Agent Session起動時に`TYPESAFE_API_KEY`が設定されていれば、Workerとは別にloopback専用の非LLM Jev decision helperを起動する。Coordinatorは必要な時だけ次のCommandを同期実行できる。

```sh
npm run agents -- _jev-assess <ticket.md|ticket-id> <assessment>
```

`assessment` は `dispatch-readiness`、`repository-ownership`、`scope-clarity`、`validation-level`、`reasoning-effort` のいずれか。Commandはhelperの返答まで待機し、成功時はstdoutへchoice／confidence／latency／modelを返す。Worker割当、Worker queue、Ticket attemptは変更しない。

結果は `implementation-tasks/runtime/jev-assess/<ticket-id>/` に保存する。ArtifactにはJevへ送った正規化済みTicket State、固定Choice question、choice／confidence／probabilities、usage、latencyを含め、API KeyとRaw API responseは含めない。helperやTypeSafeが利用できない場合は `status=unavailable` を返し、Coordinatorは自身の判断で続行する。


### Jev接続と収集状況の診断

新しいJev requestには成功／失敗を問わず`attempts`を残す。失敗時には`network_code`（DNS一時失敗／名前解決失敗／接続拒否／切断／接続timeout／TLS等の分類）を保存し、raw error messageや接続URLは保存しない。一時失敗は短いbackoffで再試行する。旧artifactの`connection-error`は原因を遡って細分化できない。

Coordinatorの `_jev-assess` 呼び出しはhelper停止・接続失敗も含め、`implementation-tasks/runtime/jev-assess/invocations/<request-id>.json`に記録する。ここに記録がない場合は「今回のCLIが呼ばれていない可能性」と「過去に記録を収集していなかった可能性」を区別して検討する。

欠損の診断は次のコマンドで実行する。

```sh
npm run agents -- _jev-audit
```

このコマンドはread-onlyの集計JSONを標準出力に表示する。Worker側はJev状態、HTTP診断、canary、実モデルとeffortを、Coordinator側はJev呼び出し回数・評価の有無・最終判断の有無を集計する。最終判断なしは`pending-review`、`active-attempt`、`closed-without-decision-record`、`prior-attempt-unknown`、`history-unavailable`に分けて数える。後ろ3分類について、保存済みRuntime stateだけでは過去に受入済みかを確定できない場合があるため、単純に全件を記録バグと扱わない。

`jev-shadow`の`execution.route.logical_reasoning_effort`はAWOP内の選択（`max`など）、`actual_model`と`actual_reasoning_effort`は実際にCodexが使った設定である。`max → gpt-6.1-sol/medium`は意図されたポリシー変換であり、Jevとの不一致として扱わない。

## Runtimeと復旧

既定の `implementation-tasks/runtime/` はGit対象外の一時情報であり、進捗の正本ではない。`state.json` は割当・attempt、`session.json` はpane、`worker-host/` は回収前artifact、`reports/` は回収済みReportを持つ。

`UNAVAILABLE` をSTOPPEDと推測してcleanupしない。Session／Runtimeを保持してTransportを再確認する。Runtime schemaの移行・削除は稼働Sessionを停止してから行い、正式Ticketを元に復旧する。Test用Runtimeの隔離は[Agent Runtimeの隔離](../../docs/dev/agent-runtime-isolation.md)を参照する。

## Hostの実行事故と通知・Build世代

`npm run agents` は型検査済みの新しいBuild世代を生成し、`repository-agents-current`を原子的に切り替える。起動済みHostは自身の世代を使い続けるため、別CommandのBuildで実行入口を削除しない。稼働Hostが使う旧世代を削除しない。過去世代の整理はSessionの使用終了を確認した別の保守操作で行う。

新Hostはbegin／spawn事故でもsanitizedなexec_error Reportを保存し、Coordinatorへ回収を通知する。通知失敗時はattempt内のnotification.jsonへ未送達を保持し、最大3回、各通知subprocessは15秒以内で再試行する。Transportが利用できない間に到達を保証したり、成功扱いにしたりしない。Coordinatorは保存されたReportを確認して_collectし、部分成果と実行事故をIN_PROGRESSの同じTicketから継続する。

現在起動中のHostはコードを自動更新しない。Host側の新しいReport保存／通知再試行を採用するには、利用者が全WorkerのIDLEを確認したうえでAgent Sessionを再起動する。CoordinatorはSessionを停止／再起動しない。Build入口の修正は新しいCLI呼び出しから使われる。Credential、Raw stderr、秘密の環境値を通知へ含めない。

Codex向けCoordinator通知は、本文をWezTermのpasteとして送り、その後Kitty Enterを `--no-paste` で別送信する。本文まで連続キー入力として送ると、Codexのpaste burst検出がEnterを貼り付け内の改行として取り込む可能性がある。本文の送信失敗時はEnterを送らず、いずれかの送信失敗をtransport失敗として扱う。非Codex向けの既存CR送信は維持する。

通知の成功判定はWezTerm subprocessの正常終了であり、Codexが依頼を受理・実行したことのACKではない。Report artifactとattemptの実状態を確認して回収する。通知送信の修正も、起動済みHostが呼ぶ旧launcherには自動適用されない。新CLIからの通知には新世代を使うが、全Workerの通知へ適用するには利用者によるSession再起動が必要になる。

### Phase 2の判断結果・Workflow観測

Jev decision helperは既存のTicket判断に加え、`ticket-decomposition`、`acceptance-criteria-coverage`、`change-risk`、`worker-report-triage`、`retry-reason`、`review-requirement-violation`、`review-fix-necessity` を提供する。

これら7種類はCodexがPR/Ticket/Reportの根拠を調査し、出典付きの短いJSON（`ticket_id`、`subject_ref`、`snapshot`、`summary`、`candidate_decision`、`evidence[]`）を作成して呼び出す。具体的な入力と使用タイミングは [Jev Decision Support](../skills/awop-jev-decision-support/SKILL.md) を参照。

```sh
npm run agents -- _jev-assess implementation-tasks/runtime/jev-evidence/CASE.json worker-report-triage
npm run agents -- _jev-assess implementation-tasks/runtime/jev-evidence/CASE.json retry-reason
npm run agents -- _jev-assess implementation-tasks/runtime/jev-evidence/CASE.json review-requirement-violation
npm run agents -- _jev-assess implementation-tasks/runtime/jev-evidence/CASE.json review-fix-necessity
npm run agents -- _jev-outcome jev-assess/<case-id>/<assessment-artifact>.json <final-choice>
```

結果は `implementation-tasks/runtime/jev-assess/<case-id>/` に保存する。Jevの選択肢・confidence・probabilities・使用Token・latency、Codexの最終判断・一致状況を保持する。判定時のHead/attemptを`snapshot`へ固定すること。JevはGate、Merge可否、Ticket状態を直接変更しない。任意の評価なので未呼び出しはartifactが作られず、集計時に評価されなかった判断を母数から勝手に除外しない。

共有時はhelperの `jev-assess/helper.json` （ローカルIPC認証トークン）を除外し、証拠JSONやartifactに機密情報がないことを確認する。

### Phase 2観測モード

Coordinatorが、根拠が揃った判断分岐を継続評価するためのオプトイン環境変数は `AWOP_JEV_EVALUATION=1`。Agent Session起動元で設定してから `npm run agents -- start` する（既存Sessionの場合は一旦stopし、起動環境を更新する）。毎回の呼び出しはCoordinatorのSkillに従うものでAPIが自動呼び出しを強制するわけではない。評価された判断の最終choiceは `_jev-outcome` で追記し、JevとCoordinatorの差を後で集計する。既存の `AWOP_JEV_SHADOW` とは別の設定であり、Jevの判定だけでWorker routingやMerge判断を変更しない。
