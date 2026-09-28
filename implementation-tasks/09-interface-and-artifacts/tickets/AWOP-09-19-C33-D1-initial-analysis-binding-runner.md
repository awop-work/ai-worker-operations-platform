# AWOP-09-19-C33-D1: 初期解析用Local Git RootのRunner登録

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[08](../../../requirements/08-maps.md) 13.7〜13.8
- 親：AWOP-09-19-C33
- 依存：AWOP-09-19-C26、AWOP-09-19-C33-D0、AWOP-09-19-C33-D3
- 所有Repository：`awop-runner`

## 目的

Runner Ownerが初期解析前に許可済みRepository Bindingと手元のGit Rootを結び付け、Task Worktreeなしで読取専用解析できるようにする。

## Write Scope

- `initial-analysis/`のRepository Binding SourceとResolver
- `remote-cancel-production-host.ts`の必要なHost接続
- `remote-cancel-repository-binding-state.ts`の必要な登録・解除境界
- `remote-cancel-runtime-state.ts`の必要なStorage契約
- `main.ts`の公開境界
- `README.md`の登録・解除手順への導線
- `docs/dev/initial-analysis-repository-binding.md`の登録・解除手順
- `tests/integration/awop-09-19-c26-initial-analysis-git.test.ts`の導入後経路の検証
- `tests/unit/initial-analysis/`の登録・解除・Resolver検証
- `package.json`のProtocol v2依存Revision固定
- `package-lock.json`の同Revisionへの更新

## 対象

- [x] Runner Ownerが許可済みBindingとLocal Git Rootを初期解析前に登録・確認・解除できる
- [x] Repository ID、Runner ID、Project、Binding ID、基準Branch、RemoteをGit実体と照合する
- [x] 古いBinding、差し替え済みRemote、古いSession・Restore Generation、別ProjectのRootを拒否する
- [x] Binding未登録時は明確な解除手順を示して安全停止し、Local Path・Source Code本文・CredentialをControl Planeへ送らない

## 対象外

- Control Planeの認可・配送（C33-D0）、Task Worktree実行、Map確定

## 受け入れ条件

- [x] Task履歴のないProjectで登録したLocal Git Rootを通常起動のRunnerが解決し、読取専用初期解析からDraftを提出できる
- [x] 再起動・再送・解除・不一致のIntegration Testで安全停止と復旧を確認する
- [x] Source Code本文とLocal Pathが送信Payloadに含まれない

## 検証

- [x] Typecheck、Lint、Build、`git diff --check`、対象Unit／Integration Test
- [x] C33-D0の確定済みContractを使った新規Projectの初期解析E2E確認

## 実装メモ

C26のinstalled ResolverとAWOP所有の`repository-bindings`を使う。現行Task Worktree以外の発行経路を追加し、Command入力からLocal Pathを決めない。Protocol変更が不可欠と分かった場合はCoordinatorへ報告し、別所有Repositoryの変更をこのTicketで行わない。

## Coordinator Review（attempt-01）

11 Pathの報告を確認し、Write Scopeの具体的なHost・Storage・手順・Test Pathを明記して回収した。WorkerのTypecheck、326 Unit、41 Integration、Build、差分検査は成功。ただし通常経路が成立しない。Control Planeの`analysis-binding-repository-store.ts`は`analysisBindingId`を専用`bindingIdFactory()`で発行し、Repository Runner Bindingの`repositoryRunnerBindingId`は別に発行される。現Runnerの`compareBinding()`は両IDの一致を必須にしており、登録Rootが一意でも解析を拒否する。`tests/integration/awop-09-19-c26-initial-analysis-git.test.ts`は両IDを同値にしたFixtureなので検出できない。異なるIDを持つ通常の登録→Command→Draft経路をTestに含め、対応関係を安全に検証しつつ動作するよう修正する。C33-D0と横断E2Eも受入前に確認する。

## Coordinator Review（attempt-02）

WorkerのTypecheck、Unit 326件、Integration 41件、Build、差分検査が成功し、別IDの登録→Draft経路も確認した。ただしRepository Runner BindingをServerで差し替えた後、Runnerに古い登録だけが残る場合を拒否できない。現行Protocolの`RunnerInitialAnalysisCommand`にRepository Runner Binding IDがなく、Control Planeの開始処理も許可済みBindingのIDを解析Commandへ渡さないため、同じProject・Repository・Runnerの古い登録を唯一の候補として解決してしまう。再登録で新旧2件になれば安全停止するが、再登録前の期間を守れない。Unit Testは登録・解除と別Projectだけで、古いServer Binding、Remote差替え、再起動、複数登録の否定系を直接確認していない。D2／D3でCommandへ確定Bindingを結び、Runner側はそのIDでのみ解決する。ProtocolとControl Planeは本Ticketの所有外で変更しない。受入までIN_PROGRESS。

## Coordinator引継ぎ（Protocol v2）

Protocolの受入済み契約を公開Commit `65cda4d` としてGitHub `awop-work/awop-protocol` のPR #9へ反映した。利用者は2026-09-28、Runner Workerがこの公開Commitをnpmで読み取り取得し、`package.json`と`package-lock.json`へ固定することを明示的に許可した。送信はGitHubへの取得リクエストだけとし、AWOPファイルや秘密情報は送信しない。C33-D3のControl Planeから確定Binding IDが配送された後、同IDに一致するLocal Rootだけを解析に使う。

## Coordinator Review（attempt-03）

Reportの14 PathとRunner差分を回収した。Protocol依存をTicket指定の`65cda4d`に再同期した後、RunnerのTypecheck、330件のUnit Test、41件のIntegration Test、Build、差分検査は成功した。Runnerの`package.json`にはLint Commandがない。

ただし、Task履歴のない新規Projectから実Runnerへ接続する専用`awop_test`結合確認では、Project／Runnerの認可とRepository Runner Bindingの発行は成功したが、RunnerのDraft送信をControl Planeが`INITIAL_ANALYSIS_RUNNER_TRANSPORT_SCOPE_DENIED`で拒否し、`InitialAnalysis.start`は`DENIED`になった。解析Bindingは発行済みでDelegationは`IN_FLIGHT`のまま残る。Control Planeの`initial-analysis-runner-transport.ts`はDraftのOperation IDとResult IDに未加工のAnalysis Binding IDを使う一方、Runnerの`initial-analysis/runner.ts`は同IDをSHA-256化して送る。D1のWrite Scope内で両IDを契約に合わせ、対応するTestを追加してから再提出する。Coordinatorは修正後に同じ結合確認を再実行する。受入条件が未成立のためIN_PROGRESSを維持する。

## Coordinator Review（attempt-04）

Reportの14 Pathと実差分を照合した。DraftのOperation ID／Result IDをControl Planeが期待する未加工のAnalysis Binding IDへ修正し、初回・再送・再起動のTestに同じ識別子の確認を追加した。古いRepository Runner Binding IDとLocal Git Remote差替えの安全停止、登録・解除、Session／Restore Generation、Project境界も対象Testで確認した。RunnerのTypecheck、Test Compile、330件のUnit Test、41件のIntegration Test、Build、`git diff --check`は成功。RunnerにはLint Scriptが存在しないため実行対象なし。

CoordinatorはTask履歴のない新規Projectについて、C33-D0／D3のControl Plane認可・配送と実Runnerの登録済みLocal Git Rootを接続し、専用`awop_test`の隔離Schemaで再検証した。Project／Runner認可と同じRepository Runner Binding IDを確認し、DraftとResultの送信後にRunnerは`RECEIVED`、Control Planeは`STARTED`、Delegationは`ACCEPTED`になった。送信EnvelopeにTask／Execution ID、Local Path、Source Code本文が含まれないことを確認した。専用Testは1件成功し、受入用の一時Source・生成物は削除した。再起動・再送・解除・不一致は、実File StoreとGit Rootを使うRunnerのUnit／Integration Testで確認した。
