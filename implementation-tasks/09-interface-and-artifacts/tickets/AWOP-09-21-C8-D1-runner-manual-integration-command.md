# AWOP-09-21-C8-D1: Runnerで手動統合確認Commandを処理する

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（C8のRepository間接続追補）
- 対応要件：`requirements/04-workflow.md` §手動Integration Confirmation、`requirements/12-acceptance-scenarios.md` AC-17
- 対応AC：AWOP-09-21の手動Integration Confirmation
- 親：AWOP-09-21
- 依存：AWOP-09-21-C7（DONE）、AWOP-09-21-C8のControl Plane Command／Result契約確定
- 所有Repository：`awop-runner`

## 目的

利用者が手動指定した統合対象を、認証済みRunnerがC7の照合器で検証し、その結果を既存Task TransportからControl Planeへ返す。

## Write Scope

- `src/transport/task-transport-http.ts`
- `src/execution/runner-task-ingress-contract.ts`
- `src/execution/runner-task-ingress.ts`
- `src/execution/runner-task-ingress-parsing.ts`
- `src/execution/runner-task-ingress-durable.ts`
- `src/execution/task-execution-contract.ts`
- `src/runtime/`
- `src/repository/manual-integration-verification.ts`
- `tests/unit/`
- `tests/integration/`

## 対象

- [x] `INTEGRATION_CONFIRMATION` Commandを既存Task Commandの認証済みSession・Project・Task・Execution・Repository Bindingに限定して受け、Repository＋PR番号またはCommit SHAをC7の照合器へ渡す
- [x] 固定Commandは`safeParameters`の`repositoryId`、`taskKind: "REPOSITORY_COMMAND"`、`command: "INTEGRATION_CONFIRMATION"`とし、`args[0]`を`{schemaVersion: 1, target}`として解析する
- [x] C7のCONFIRMED／WAITING結果を既存Task Result Envelopeのpayload直下に`integrationConfirmation`として載せ、通常の`result`には`status: "COMPLETED"`を含める。これによりControl Planeが照合Evidenceと通常Resultを別々に検査できる
- [x] 再送・再起動時もCommand／Resultの識別子と既存Journalを使い、同一操作を重複実行・重複確定しない

## 対象外

- 別PR／Commitの自動探索、RemoteへのPush、Web入力UI、Control PlaneのEvidence永続化

## 受け入れ条件

- [x] 正しい手動指定ではC7の通常Merge／Squash／Cherry-pick照合結果が認証済みResultとして返り、Control PlaneのC8受信形と一致する
- [x] 別Project／Repository／Runner、古いSession・Generation、無効な対象、検証不一致・Revert・Remote不明ではCONFIRMEDを返さない
- [x] Commandの任意の`args`を一般Shell実行へ流さず、固定された手動統合確認形式だけを解釈する
- [x] Result再送では同じ識別子を維持し、Control Plane側の重複Evidence防止と整合する

## 検証

- [x] 固定CommandのParser・認可境界・Result EnvelopeのUnit Test
- [x] 既存Task TransportとC7照合器を接続した一時Git RepositoryでのIntegration Test
- [x] 不一致・越境・古いSession／Generation・再送の否定系、型検査、`git diff --check`

## 実装メモ

C7の照合器は受入済みだが、現行Runnerには`INTEGRATION_CONFIRMATION` Command Consumerがない。C8のControl Planeは既存Command Outboxから`taskKind: "REPOSITORY_COMMAND"`、`command: "INTEGRATION_CONFIRMATION"`と`args[0] = JSON.stringify({schemaVersion: 1, target})`を発行する。Runner Result payload直下の`integrationConfirmation`をEvidence用、`result.status = "COMPLETED"`を通常Task Result用として固定する。CoordinatorはC8 Control Plane実装・Parser・専用DB保存Gateを確認し、両方の格納先とStatusが独立して処理されることを確認した。GitHubの実接続・Pushは行わず、局所のGit Fixtureで検証する。

## Coordinator Review（attempt 1）

completed Reportを回収し、Runner差分11ファイルを確認した。`INTEGRATION_CONFIRMATION`は単一JSON引数の固定形式でのみ解析し、対象外Task kind・追加引数を拒否する。認証済みTask ingressの既存Project／Task／Execution／Repository scope、Repository Binding、現在Session／Generationの検査を通った後にC7照合器へ渡し、Task Execution Boundaryの汎用Shell実行には流さない。C7結果はResult Envelopeのpayload直下へ分離し、`result.status = COMPLETED`を維持する。既存Journalによる重複・再起動再送と一時Git RemoteのMerge成功を確認した。Worker報告の型検査、Test compile、C7／C8-D1 focused Test 17件、`git diff --check`は成功。C7のRepository／不一致／Revert／Remote不明の否定系と、共有Runner ingressのSession／Generation検査を含め受入条件を満たすため、AWOP-09-21-C8-D1を`DONE`へ受け入れた。
