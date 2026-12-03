# AWOP-05-10-F9: C1実macOS Credential境界Probe

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（C1追補）
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7、[13 決定事項](../../../requirements/13-decisions.md) B-06
- 対応AC：AC-10、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 対象Ticket：AWOP-05-10-C1
- 依存：AWOP-05-01-P2、AWOP-05-08、AWOP-05-10-C0、AWOP-05-10-F2、AWOP-05-10-F4-R1、B-06
- Group：AWOP-05-10-fixture
- Integration target：Runner Repositoryの`main`
- Group Branch：`coordination/awop-05-10-fixture`
- Base commit：`e8faf23710acacf6e4c8a3a81febcc97529bddd6`

## 目的

承認済みApple Silicon／macOS 26.xで、実Credentialや利用者のGit／SSH設定へ触れずに、Task相当のApp Sandbox childからmacOS Keychain、Git credential helper、Git credential store、SSH agentへ到達できないことと、その制約がchildへ継承されることを実測する署名可能なProbeを用意する。固定された無害sentinelだけを一時作成し、状態と固定Reason Codeだけを返す。

## Write Scope

- `tests/fixtures/awop-05-10-c1-macos-credential-host/`（新規。最小Swift Host／child、entitlement、build／run driver）
- `tests/integration/awop-05-10-c1-macos-credential-host.test.ts`（新規）
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-F9/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存`AWOPSandboxHost` Workspace、既存F2／F6／F7 Fixture、製品Source、配布Script、Package、Lockfile、C1 Runbook、署名済みArtifact、正式Ticket、領域README、`EXECUTION_ORDER.md`は変更しない。追加Pathが必要な場合は実装を広げず、理由をpartial ReportでCoordinatorへ返す。

## 対象

- [x] 最小HostとApp Sandbox childをRunnerのtest-only Fixtureとして固定し、arbitrary command、URL、Path、環境値を外部入力に取らないbuild／run driverを用意する
- [x] macOS KeychainはProbe専用service／account／無害sentinelだけをHost側で作成し、Task childから値を取得できないことを確認した後、必ず削除する
- [x] Git credential helper／storeとSSH agentは専用一時Directory／偽Endpoint内の無害sentinelだけを使い、利用者の`HOME`、Git設定、既存SSH socket、実Credentialへ接続しない
- [x] Host→childのApp Sandbox／entitlement継承を実署名状態と実行時状態の両方で確認し、4境界を個別に`DENIED`／`NOT_MEASURED`／`RELEASE_BLOCKER`で返す
- [x] 実行終了時にKeychain item、process、socket、一時File、Fixture stateをcleanupし、Credential値、sentinel値、ローカル絶対Path、Raw Log、Command全文をEvidenceへ含めない

## 対象外

- 利用者の既定Keychain item、Git credential helper／store、SSH agent、実Repository、外部Network
- Production RunnerのApp Sandbox化、製品Hostの置換、`AWOPSandboxHost`の変更
- Developer ID秘密鍵、notary credentialの取得・Import・出力
- B-08測定、Backup復元、公開判定E2E

## 受け入れ条件

- [x] ad-hocまたは明示指定された署名Identityで再現可能にbuildでき、IdentityやCredentialをEvidenceへ出力しない
- [x] Developer ID署名済みProbeを指定した実macOS Attemptで、4境界とchild継承を個別判定できる
- [x] 一つでも境界、署名、entitlement、継承、cleanupを確認できない場合は総合`PASS`にせず、`NOT_MEASURED`または`RELEASE_BLOCKER`を返す
- [x] 実Credential、利用者設定、外部Networkを使用せず、Evidenceに秘密値・ローカル絶対Path・Raw Logを含めない
- [x] 対象Typecheck、Swift build／署名構造Test、専用Integration Test、否定系、`git diff --check`が成功する

## 検証

- [x] Runner対象Typecheck
- [x] Swift Host／child buildとentitlement／署名構造Test
- [x] 4境界、child継承、cleanupの実macOS Integration Test
- [x] unsigned／entitlement不一致／境界未測定／cleanup失敗の否定系
- [x] Evidenceの秘密値・ローカル絶対Path非含有
- [x] `git diff --check`と変更PathのScope確認

## 実装メモ

F2の固定4境界名と安全なEvidence形式を再利用するが、Synthetic結果を実OS結果へ変換しない。実行Driverは専用一時Directoryを自ら作成し、呼出側から任意Pathを受け取らない。Workerは署名・Apple送信を実施せず、まずlocal buildとfail-closedな測定入口までを実装する。Developer ID署名／notarizationがC1 Evidenceに必要な場合は、Worker受入後にCoordinatorが既存の明示承認範囲と対象Artifactを確認して実行する。
