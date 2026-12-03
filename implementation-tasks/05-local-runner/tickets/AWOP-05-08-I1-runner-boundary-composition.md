# AWOP-05-08-I1: Runner Task境界の実経路統合

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（AWOP-05-08の未実施親Gateからの統合Follow-up。C0〜C3の標準工数へ二重計上しない）
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-21、20.1共通安全確認
- 移管元：AWOP-05-08の実Runner起動経路統合範囲
- 依存：AWOP-05-04、AWOP-05-05、AWOP-05-06、AWOP-05-08-C0、AWOP-05-08-C0-R1、AWOP-05-08-C0-R2、AWOP-05-08-C1、AWOP-05-08-C2、AWOP-05-08-C2-R1、AWOP-05-08-C3、AWOP-05-08-C3-R1
- 実行Wave：W10（05-04〜05-06と05-08-C0〜C3の実装契約が揃った後）

## Group実行Context

- Canonical Group：`AWOP-05-08`
- Integration target：`main`（開始Base `05414c8644871bacca3df16dcd7f15aaaa93b2b5`）
- Group Branch：`coordination/awop-05-08-runner-boundary-composition`（所有者：Coordinator）
- Worktree：Group Branchの現行Repository worktree
- 実装方式：単一Workerによる逐次実装。子Branch／追加Worktreeは作成しない
- Scope：本Ticketの`Write Scope`だけを予約し、AWOP-05-08-C0〜C3の既存実装は読み取り参照に限る

## 目的

AWOP-05-08-C0〜C3の境界Policyを、実際にAI CLIまたはRepository由来Commandを起動するRunnerのTask実行経路へ一度だけ接続し、必要な制限を適用できない場合は子processを開始せず安全停止する。

## Original Write Scope（attempt-01／02完了済み、Review Follow-upでは予約しない）

- `src/local-runner/main.ts`
- `src/local-runner/task-execution.ts`（必要な場合の実行境界Composition Module）
- `tests/unit/awop-05-08-runner-boundary-composition.test.ts`
- `tests/integration/awop-05-08-runner-boundary-composition.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-08-I1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

AWOP-05-08-C0〜C3の既存Source／Test、Credential Store／Keychain、Transport／Session、Journal／Schema／Migration、Git Finalizer、配布物、Developer ID署名、notarization、`package.json`、Ticket statusは変更しない。実行経路の既存契約が別Pathで確定した場合は、READY化前にWrite Scopeを実Pathへ更新する。

## 対象

- [x] AI CLIとRepository由来CommandのTask起動を一つの実行境界Compositionへ集約する
- [x] Worktree、Environment、Process Group、egress、Resource／起動前Probeの各Policyを起動前に適用する
- [x] 必須PolicyまたはOS境界Capabilityが利用できない場合、子processを開始せず`DISABLED`相当の安全停止結果を返す
- [x] child／grandchild processへ同じWorktree、Environment、停止境界を継承する
- [x] 実Task経路の否定系と、Credential値・ローカル絶対Pathを含まない結果を検証する

## 対象外

- 新しいOS隔離方式、Native Host、privileged helper、Network Extensionの選定・実装
- Developer ID署名、notarization、配布、install／uninstall、実Credential、外部Service接続
- Credential Store／Keychainのlifecycle
- Transport、Session、Journal、Checkpoint、Git Finalizerの本体実装
- C0〜C3のPolicy再実装または既存Policyの別Pathへの複製

## 受け入れ条件

- [x] 構成済みLifecycle adapterを受け取る実RunnerのTask起動が、許可済みの一つのComposite Boundaryを経由し、未隔離の直接spawn経路を持たない
- [x] Worktree外Path、未許可Environment、Runner／Git／SSH Credential境界を含むTask起動を拒否できる
- [x] Process Group、egress、Resource／Probe、OS境界のいずれかが未成立の場合、Taskを開始せず安全停止する
- [x] child／grandchildを含む実Task経路で、TimeoutまたはCancel時に全Process Groupを停止できる
- [x] 既存のC0〜C3、Transport、Journal、Credential Storeの責務を重複実装しない

## 2026-09-05 PR #81 再レビュー追補

最新Headの再レビューで、Production entrypointの実wire不足、authenticated ingressとdurable Operation Journalの未接続、Lease更新失敗時の60秒猶予・Checkpoint／正常停止窓の不足が判明した。既存R1〜R3の受入記録は保持するが、I1の最終DONE判定を取り消し、次の追補を完了してから再受入する。

- [x] [AWOP-05-08-I1-R4](./AWOP-05-08-I1-R4-production-entrypoint-wiring.md) Production Runner entrypoint配線（CANCELED：現行W10のLocal contract Scope外。実Host bootstrapは後続の正式Ticketへ分離）
- [x] [AWOP-05-08-I1-R5](./AWOP-05-08-I1-R5-durable-operation-journal-ingress.md) Durable Operation Journal Ingress接続
- [x] [AWOP-05-09-C1](./AWOP-05-09-C1-lease-watchdog-stop.md) Lease 60秒猶予、Checkpoint、正常停止窓（2026-09-05時点の停止記録。2026-09-06にAWOP-05-09を再開し、別Groupで再検証）

## 検証

- [x] Unit Test：Composite Boundaryの起動前判定と未成立時の子process未起動
- [x] Integration Test：実Task起動、child／grandchild継承、Timeout／Cancel
- [x] Worktree外Path、Credential関連Environment、egress／Resource／OS境界未成立の否定Test
- [x] 対象Typecheck、Lint、`git diff --check`

## 実装メモ

AWOP-05-08-I1は、C0〜C3が提供するPolicyと、AWOP-05-04〜05-06が提供するRunnerの実行契約を接続する統合Ticketである。OS隔離方式をこのTicketで再選定せず、利用可能なCapabilityがなければ安全停止する。Developer ID署名・notarization・配布実機Evidenceは通常開発の着手条件にせず、Release／実macOS試験のAWOP-05-10で扱う。依存する実Task起動契約とWrite Scopeが確定するまでDispatchしない。

## Coordinator受入確認（2026-09-05）

attempt-01／02のReport、Summary、実差分を突合し、AI CLIとRepository Commandが`src/local-runner/main.ts`の共通Task実行入口から単一のComposite Boundaryを通ることを確認した。起動前にWorktree、Environment／Credential、Process Group、egress、Resource／Probe、Runner Availability、Execution Queue、OS境界を検証し、未成立時は子processを開始せず`DISABLED`へ倒す。既存C0〜C3、Transport、Journal、Credential Storeの責務は再実装していない。

Coordinatorが修正後SnapshotでUnit 3件、macOS Integration 3件を再実行し、child／grandchildのWorktree・Environment継承、OS境界Capability呼出し、Timeout／Cancel時の両process消滅、Worktree／Credential／egress／Resource／OS否定系、結果へのCredential値・PID・ローカル絶対Path非混入を確認した。`npm run typecheck:runner`、spikes対象Typecheck、対象ESLint、`git diff --check`も成功した。Repository全体回帰はGroup統合Snapshot／PR CIへ委譲する。

## PR #81 Review再開（2026-09-05）

最新HeadのReviewで、OS boundary objectが実process startを所有せず通常spawnへ破棄されること、export helperがauthenticated Runner ingressへ接続されていないこと、Environment／egress許可をuntrusted Task入力が選べること、credential否定Testが不正kindで早期rejectされることを確認した。要件8.6〜8.7とADR 0003に反するため、上記受入を撤回し、本Ticketを`IN_PROGRESS`へ戻す。

| Review Follow-up | 対象 | 依存 | 状態 |
| --- | --- | --- | --- |
| [AWOP-05-08-I1-R1](./AWOP-05-08-I1-R1-owner-policy-boundary.md) | Runner Owner Policy境界 | C1、C2 | DONE |
| [AWOP-05-08-I1-R2](./AWOP-05-08-I1-R2-os-owned-process-start.md) | OS境界所有Process Start | R1 | DONE |
| [AWOP-05-08-I1-R3](./AWOP-05-08-I1-R3-authenticated-task-ingress.md) | Authenticated Task Ingress統合 | R2、05-05、05-06 | DONE |

## PR #81 Review受入記録（2026-09-05、追補により保留）

R1〜R3のReport、Summary、実差分と要件8.6〜8.7を再照合し、Owner-owned policy、OS-owned process start、authenticated lifetime ingressを同一Composite Boundaryへ接続した。`runRunnerMain(adapter)`は単一ingressを一度だけ構築し、Task、Cancel、Lease失効を同じinstanceへ流す。未認証、stale Session、不一致identity、Owner／OS境界未成立ではprocessを開始しない。外部Service、署名／配布は当Ticket対象外のRelease Gateに維持する。一方、concrete HTTPS／WSS host bootstrapはRelease／Staging環境の前提ではなく、R4に必要なRepository-level code contractであり、adapter未指定時はその契約が無いものとしてTask modeを起動しない。

Coordinator再実行でR3 Unit 6件、R3 Integration 8件、Transport 3件、Heartbeat単独4件、Runner／spikes Typecheck、対象ESLint、Runner compiled build、`git diff --check`が成功した。ただし最新ReviewのHigh 1〜3により、この記録はR1〜R3の範囲に限った受入であり、I1／親AWOP-05-08の最終DONE判定には使わない。R4、R5、`AWOP-05-09-C1`の完了後に最新Headで再確認する。

## Coordinator追補状況（2026-09-05）

- R5 は Report、実差分、局所Validationを確認して `DONE`。R4 は fail-closed 部分成果を確認したが、直接起動から既存境界へ依存を束ねる concrete host bootstrap が未実装である。これをWrite Scope外の先行コード契約待ちとして `BLOCKED` とした以前の判定は、必須Scopeの分解不備を誤分類したものであり、R4を `IN_PROGRESS` に戻す。`AWOP-05-09-C1` は利用者指示で `CANCELED` とし、I1 は `IN_PROGRESS` を維持する。

## 2026-09-05 Scope判定（PR #81 High 1）

- High 1が指摘する直接起動時のconcrete Host bootstrapは、技術的には将来の接続不足を示す。しかし、現行RepositoryにはHTTPS／WSS connector、Runner Owner設定Resolver、OS capability provider、Binding-aware Worktree bootstrapの具体実装契約がなく、R4のWrite Scopeもそれらを追加できない。
- 要件8.7とADR 0003が現時点で求めるのは、必要な実行制限を適用できないRunnerがTaskを受領・開始せず`DISABLED`／`RELEASE_BLOCKER`へ安全停止することである。`runRunnerMain(adapter)`によるLocal FixtureのComposite検証と、adapter未指定の直接起動をfail-closedにした実装はこの開発段階の範囲を満たす。Production Runnerを有効化したとは扱わない。
- よって、High 1を現行W10 Local contract PRの必須修正へ昇格させることは、未定義のHost依存を推測実装するScope不一致になる。R4は`CANCELED`とし、同じTicketを再Dispatchしない。具体的なHost bootstrapは、Transport/API、Owner設定、OS capability、Worktree bindingの契約が揃った後に別の正式Ticketとして起票する。
- この判定により、I1の現行ScopeはLocal Runnerの安全なComposite境界とfail-closed契約までで完了とし、I1を`DONE`へ戻す。親AWOP-05-08のProduction受領は引き続き`DISABLED`／`RELEASE_BLOCKER`であり、Release／Stagingの未実施を理由にしたDONE判定ではない。
