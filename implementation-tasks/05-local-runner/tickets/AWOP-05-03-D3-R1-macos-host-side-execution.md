# AWOP-05-03-D3-R1: 固定WorkerのD3専用macOS Host-side実行経路

- 状態：DONE
- 優先度：P0
- 見積もり：3人日（D3実行基盤追補。AWOP-05-03標準工数とは別枠）
- 対応要件：`requirements/05-local-runner.md` 8.1、8.7、`requirements/13-decisions.md` B-06、`decisions/0003-local-runner-safety-boundary.md`
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 対象Ticket：AWOP-05-03-D3
- 依存：AWOP-05-03-D0〜D2、AWOP-05-03-D1-R6、B-06、AWOP-05-03-D3の実行停止Gate契約
- Group：AWOP-05-03-D3-R1
- Integration target：同一Repositoryの`main`（開始Base `a4fdcc7cca078d1279ef8ef908d43b15059482c3`）
- Group Branch：`coordination/awop-05-03-d3-host-context`（Coordinator所有、開始Base `a4fdcc7cca078d1279ef8ef908d43b15059482c3`）
- 実装方式：単一Workerによる逐次実装。子TicketのBranch／Worktreeは追加せず、Group Branch上で実行する

## 目的

固定WorkerのCodex `workspace-write` Sandboxへ署名Identity、Provisioning、Keychainを直接渡さず、D3だけが同じmacOSログインユーザーのHostプロセスから、利用者が指定した署名済みHost／Child／Bridge Bundleを検証・利用できる狭いHost-side経路を成立させる。Workerへ返す情報はD3の安全なStatusと一致判定だけとし、実Keychain値と署名資材をAI Shellへ露出させない。

## Write Scope

- `scripts/agents/worker-host.ts`
- `scripts/agents/macos-d3-host-runner.ts`
- `tests/unit/agent-macos-d3-host-runner.test.ts`
- `tsconfig.repository-agents.json`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-03-D3-R1/`（新規Summaryのみ）

## 対象

- [x] `AWOP-05-03-D3`のAttemptだけを識別し、通常のWorker Attemptの実行経路と分離した一時Host-side Brokerを起動する
- [x] Host-side Brokerが、HostプロセスのmacOSユーザー／ログインSessionで、許可されたBundleの存在、Host／Child／Bridgeの同梱、embedded Provisioning Profile、deep strict signature、Entitlement検査を行う
- [x] Brokerが任意Command、任意Bundle、任意Keychain query、任意Access Group、任意EnvironmentをWorkerから受け取らず、固定されたD3操作だけを受け付ける
- [x] WorkerのRequestをHost-sideで検証・実行し、Workerへ返すResponseを固定Status／理由Code／一致判定へ制限する。Credential、Token、Keychain query、OS Error詳細、Certificate／Private Key、Provisioning raw data、絶対Path、Raw Logは返さない
- [x] Host-side subprocessへ渡すEnvironmentを明示的な最小allowlistへ再構成し、Codex child environmentへmacOS credential／signing contextを引き継がない
- [x] Host-side経路が使えない、Bundle検証が失敗する、Requestが不正、Timeout／Cleanup失敗の場合はKeychain操作をPASSへ変換せず、`NOT_RUN`／`RELEASE_BLOCKER`相当の安全な結果へ倒す
- [x] 一時Request／Response領域をAttempt終了時に片付け、Runtime RootをD3 EvidenceまたはBroker通信の保存先として使用しない
- [x] 固定Workerの既存一般Ticketは従来どおり`codex exec --sandbox workspace-write`で実行し、D3経路追加による権限拡大を受けない

## 対象外

Code Signing証明書・Private Key・Provisioning Profileの取得／Import、Apple Developer Portal、notarization、配布物、外部送信、System-wide daemon、root実行、`--danger-full-access`または`--dangerously-bypass-approvals-and-sandbox`の導入、製品のKeychain契約・Native bridge・Host／Child Xcode Project変更、既存Credentialの参照・Migration、D3本体の実CRUD／Lifecycle Evidence受入。

## 受け入れ条件

- [x] D3 AttemptだけがHost-side経路を起動し、別TicketではHost-side設定値、macOSユーザー環境、Broker領域が利用されない
- [x] D3 Host-side経路は、WorkerのCodex実行Shell外で署名済みBundleを検証・実行し、Workerへ秘密値・Raw Log・絶対Pathを渡さない
- [x] 署名Bundle未指定、構成不正、deep strict signature失敗、Entitlement／Profile不成立、Host process失敗、Request不正、Timeout、Cleanup失敗の各否定系が安全停止し、実Keychainを成功扱いにしない
- [x] BrokerはD3に必要な固定操作だけを実行し、任意のargv／Environment／Keychain Path／Access Group／Bundle PathをWorker入力から受け取らない
- [x] Brokerが使用するTest itemはAttemptごとの一意な範囲に限定し、終了時のCleanupをHost側で実行する。既存Credential／既定Keychain itemへ触れない
- [x] Unit TestでD3専用Routing、一般TicketのSandbox維持、Host Environment allowlist、Request／ResponseのSchema、redaction、Fail-closed、Timeout／Cleanupを確認する
- [x] 変更PathのRepository-agents Typecheck、対象Lint、Unit Test、`git diff --check`が成功する

## 検証

- [x] `npm run typecheck:repository-agents`
- [x] 変更したAgent PathのESLint
- [x] `agent-macos-d3-host-runner`のUnit Test（正常系、D3限定、入力制限、redaction、否定系、Cleanup）
- [x] `git diff --check`
- [ ] 実Keychain CRUD／Lifecycle EvidenceはAWOP-05-03-D3で、Host-side経路受入後に別途実行する

## 実装メモ

Host-side設定は固定Worker Hostの親Processだけが読む明示的なローカル設定（署名済みBundleのPath）とし、Codex childのallowlistへ追加しない。Brokerは固定Protocolと固定実行物だけを扱い、任意のShell実行口を作らない。WorkerからのRequestは一時領域へ置く最小JSONに限定し、Host側で一意なTest itemとCredentialを生成・保持してResponseへ値を返さない。実行前Gateが成立しない場合は、D3 Ticketの停止GateどおりKeychainを開かずに終了する。実行方式が既存契約の範囲を超える場合は、製品コードへ迂回実装を追加せず`followup_requests`へ返す。

## Coordinator Review

2026-09-03、PR #75のレビューで、macOS 26.xの実行時検査がなく未対応OSでfail-openになり得ること、Provisioning Profileのdecode成功だけでBundle ID・Team／application identity・Host／Child／Bridgeの対応付けを検証していないことを確認した。これは本Ticketの署名／Profile／Entitlement検査と安全停止の受入条件を満たさないため、R1を`IN_PROGRESS`へ戻す。修正範囲は既存Write Scope内とし、Host-ownedなmacOS version Gate、Profile／Info.plist／署名Entitlementの最小値突合、別OS・Profile mismatch・identity mismatchのfail-closed Unit Testを追加する。秘密値、raw Profile、UDID、Access Group、Credentialは保存・返却しない。

2026-09-03、Attempt 1のReport、Summary、実差分、受入条件、局所Validationを確認した。D3専用routing、署名Bundle／Profile／Entitlement／固定Protocol検査、allowlist、redaction、fail-closed、timeout、temporary領域、cleanupの実装とUnit／Agent回帰25件の成功を確認した。一方、実ArtifactのBridge product名が`AWOPKeychainBridge`であること、および現HostがGUI-onlyで固定stdin/stdout Protocolを持たないことを差分へ反映させるため、Attempt 1は受入せず修正を依頼した。

同日、Attempt 2のReport、Summary、実差分、受入条件、局所Validationを確認した。Bridge名を実Artifactに一致させ、Protocol宣言がないGUI-only Host、空／非JSON応答を起動前／応答検査で安全停止する実装を確認した。外部Xcode projectと実Keychain CRUDは本Ticketの対象外として記録され、現状Artifactは成功扱いされない。

同日、Attempt 3のReport、Summary、実差分、受入条件、局所Validationを確認した。Brokerの起動を`process.execPath`と同一compiled moduleの固定`D3_BROKER_SCRIPT`へ限定し、`brokerCommand`／`brokerScriptPath`の入力経路が残っていないことを確認した。また、Request／Response用temporary領域についてRuntime Rootのcanonical path・directory種別を検査し、Runtime Root内、Runtime Root未解決、判定不能ではBrokerを起動せずcleanupするfail-closed実装とUnit Testを確認した。15件のD3 Unit Test、compiled Agent回帰を含む26件、Repository-agents Typecheck、対象ESLint、Build、`git diff --check`が成功している。外部Xcode projectと実Keychain CRUD／Lifecycle Evidenceは対象外かつ未実行であり、親D3へ引き継ぐ。

2026-09-03、Attempt 5のReport、Summary、実差分、受入条件、局所Validationを確認した。Host-owned `sw_vers`の非0終了・stdout欠落・空値・形式不正、macOS 25.xをすべてHost起動前に`NOT_RUN`へ倒す否定系を確認した。Provisioning Profileの`TeamIdentifier`／`ApplicationIdentifierPrefix`とProfile entitlement、Info.plistのBundle ID、Host／Child／Bridgeの署名application identity／team identityの突合を確認し、各不一致をHost起動前に拒否することを確認した。R1専用の27件Unit Test、compiled Agent回帰38件、Repository-agents Typecheck、対象ESLint、Build、`git diff --check`が成功したため、R1を`DONE`として受入する。実Keychain CRUD／Lifecycle Evidenceは親D3の未完了Scopeとして残す。
