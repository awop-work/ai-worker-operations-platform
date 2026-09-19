# AWOP-07-12 Production Remote Cancel Transport Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (recommended) or, only when the user explicitly opts in, superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 既存のRemote Cancel handoffを、Device Credentialで認証したLocal RunnerへHTTPSで配送し、Runnerが確認したPR Close／Remote Branch削除結果でTaskを安全に`CANCELED`へ収束させる。

**Architecture:** 既存のPairing、Keychain、Credential lifecycle、Runner Session、Operation Journal、handoff repository、terminal transactionを再設計せず再利用する。不足しているvalidator、最小のCredential／Session HTTP adapter、claim／result Route、Runnerのpull loop／Finalizerだけを追加する。

**Tech Stack:** TypeScript 6、Node.js 24、Next.js 16 Route Handlers、Prisma 6／PostgreSQL、macOS Data Protection Keychain、Node test runner

**Spec:** `docs/superpowers/specs/2026-09-20-awop-07-12-production-remote-cancel-transport-design.md`

## Global Constraints

- Node.jsは`>=24.14.0 <25`、npmは`>=11.9.0 <12`を使う。
- Runtime Repository間でSourceをimportせず、境界DTOは固定commitの`@awop/protocol/runner-api`だけを使う。
- Device Credentialは確定済みの32 bytes／43文字Base64URL、30日TTL、期限7日前からrenewalという契約を変えない。
- Credential、Token、Key material、local path、Repository URL、raw Git／GitHub outputをDB、Log、Audit、Error、Journal、Resultへ保存しない。
- 無効化済みExecutionは履歴identityとしてだけ照合し、その旧Sessionを実行権限に使わない。
- Closeのconfirmed `CLOSED`より前にDeleteを渡さず、Deleteのconfirmed `ABSENT`より前にTaskを`CANCELED`へしない。
- 実GitHub接続、WSS、汎用Queue、汎用Transport framework、custom Next.js server、新しい上位runtime ownerを追加しない。
- systemd Credentialの具体的ID、Key material、VPS／Domain実値はDeploy Gateに残す。
- Mainへ直接commitせず、ProtocolとRunnerは専用worktree、Control PlaneはPR #56のHead worktreeで変更する。

## Review Focus

- Pairing response消失またはKeychain保存失敗時にCredentialを再表示しない。Task 3とTask 5で確認する。
- 再接続後の旧Session、旧Restore Generation、旧dispatch attemptでhandoffを進めない。Task 3とTask 4で確認する。
- claim期限境界の並行requestで同じoperationを二重配送しない。Task 4で確認する。
- Close／Delete通知喪失後はRemoteをprobeし、mutationを無条件に再実行しない。Task 5で確認する。
- ResultへURL、path、raw output、Client発行Evidence IDが混入した場合は副作用なく拒否する。Task 2とTask 4で確認する。

---

### Task 1: 正式Follow-upを最小Scopeで登録する

**Files:**
- Create: `implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-12-R6-production-remote-cancel-transport.md`
- Modify: `implementation-tasks/07-conflict-and-gates/README.md`

**Interfaces:**
- Consumes: AWOP-07-12 C0〜C2、PR #56 R1〜R5、AWOP-05-02／05-03／05-05の確定済み契約。
- Produces: Protocol、Control Plane、Runner、横断検証に限定した正式なReview Follow-up。

- [ ] **Step 1: Ticketを作成する**

```markdown
# AWOP-07-12-R6: Production Remote Cancel Transportレビュー追補

- 状態：READY
- 優先度：P0
- 見積もり：5人日
- 対応要件：requirements/07-conflict-and-gates.md §12.5、requirements/05-local-runner.md §8.1／§8.6／§8.7
- 対象PR：awop-control-plane#56

## 目的
既存handoffを認証済みHTTPS RouteとRunner-owned Finalizerへ接続し、実Route経由のClose→Delete→terminalを確認する。

## 対象外
WSS、一般Task transport、汎用Queue、Browser UI、実GitHub操作、Production Secret実値。
```

- [ ] **Step 2: READMEへ1行追加する**

```markdown
| AWOP-07-12-R6 | [Production Remote Cancel Transportレビュー追補](./tickets/AWOP-07-12-R6-production-remote-cancel-transport.md) | 5 | AWOP-07-12-C0、AWOP-05-02、AWOP-05-03、AWOP-05-05 | READY |
```

- [ ] **Step 3: 文書検証を実行する**

Run: `npm run check:agents && npm run agents -- --help && git diff --check`

Expected: 全commandがexit 0。

- [ ] **Step 4: commitする**

```bash
git add implementation-tasks/07-conflict-and-gates
git commit -m "docs: register remote cancel transport follow-up"
```

### Task 2: 必要なRunner wire contractだけを追加する

**Files:**
- Create: `runner-api/remote-cancel-transport.ts`
- Modify: `runner-protocol-contract.ts`
- Modify: `runner-transport-contract.ts`
- Modify: `runner-api/index.ts`
- Create: `tests/remote-cancel-transport.test.ts`
- Modify: `tests/boundary-entrypoints.test.ts`

**Interfaces:**
- Consumes: 既存`RunnerRegistration`、`RunnerTransportConnectRequest`、`RunnerSessionId`、Credential authorityの5操作、`RunnerId`、`RestoreGeneration`、`ProjectId`、`TaskId`、`OperationId`、`PayloadDigest`。
- Produces: secret-bearing registration response、既存credential lifecycle／session connectのstrict validator／response、claim、command、resultのstrict validator／serializer。

- [ ] **Step 1: 受理／拒否Testを書く**

```ts
test("remote cancel transport rejects extra and secret-bearing result fields", () => {
  const result = validSucceededResult();
  assert.equal(parseRemoteCancelResult(result).observation.state, "CLOSED");
  assert.throws(() => parseRemoteCancelResult({ ...result, evidenceId: "client-owned" }));
  assert.throws(() => parseRemoteCancelResult({ ...result, rawOutput: "provider output" }));
});

test("existing session connect and new claim validate current identity fields", () => {
  assert.equal(parseRunnerTransportConnectRequest(validSession()).sessionId, "session-2");
  assert.equal(parseRemoteCancelClaimRequest(validClaim()).restoreGeneration, 2);
});
```

Testはunknown version、余分なfield、getter、symbol key、不正ID、URL、absolute path、secret-like value、action/target不一致、成功observation欠落、失敗時observation混入も拒否する。

- [ ] **Step 2: Testを実行して未実装失敗を確認する**

Run: `npm test`

Expected: FAIL。新moduleまたはexportが存在しないことが原因。

- [ ] **Step 3: 既存契約に不足validatorとresponseを追加する**

`runner-protocol-contract.ts`の既存safe `RunnerRegistration`は変えず、Pairing交換だけに使うsecret-bearing response parserを追加する。`runner-transport-contract.ts`の既存`RunnerTransportConnectRequest`とRunner側Credential authorityの5操作を正本とし、strict request parserとversion付きresponseだけを足す。同じtypeを新moduleへ再定義しない。

- [ ] **Step 4: Remote Cancel固有契約を1 moduleに実装する**

```ts
export type RemoteCancelClaimResponse =
  | Readonly<{ version: 1; status: "CLAIMED"; command: RemoteCancelCommand; claimExpiresAt: string }>
  | Readonly<{ version: 1; status: "EMPTY" }>
  | Readonly<{ version: 1; status: "PAUSED"; reasonCode: RemoteCancelPauseReasonCode }>;

export type RemoteCancelResult =
  | Readonly<RemoteCancelResultIdentity & {
      status: "SUCCEEDED";
      observation: Readonly<{ state: "CLOSED" | "ABSENT"; observedAt: string }>;
      reasonCode: "REMOTE_STATE_CONFIRMED";
    }>
  | Readonly<RemoteCancelResultIdentity & {
      status: "FAILED" | "UNKNOWN" | "REJECTED";
      reasonCode: RemoteCancelFailureReasonCode;
    }>;
```

このfileはRemote Cancel claim／command／resultだけを公開する。通常responseへCredential fieldを持ち込まず、既存`inspect`がrenewalを準備したresponseだけreplacement Credentialを返す。

- [ ] **Step 5: Protocol全体を検証する**

Run: `npm run typecheck && npm test && npm pack --dry-run && git diff --check`

Expected: 全成功。`@awop/protocol/runner-api`から新contractをimportできる。

- [ ] **Step 6: commitし、固定SHAを記録する**

```bash
git add runner-protocol-contract.ts runner-transport-contract.ts runner-api tests
git commit -m "feat: add remote cancel transport contract"
git rev-parse HEAD
```

### Task 3: Credential発行・検証とSession接続を既存Pairingへつなぐ

**Files:**
- Create: `prisma/models/runner-device-credential.prisma`
- Modify: `prisma/models/runner.prisma`
- Modify: `prisma/models/remote-cancel-target-binding.prisma`
- Modify: `prisma/models/remote-cancel-handoff.prisma`
- Create: `prisma/migrations/00000000000042_awop_07_12_r6_runner_transport/migration.sql`
- Create: `src/control-server/runner-transport/runner-authentication.ts`
- Modify: `src/control-server/persistence/runner-registration.ts`
- Create: `src/app/api/runner/v1/register/route.ts`
- Create: `src/app/api/runner/v1/credentials/route.ts`
- Create: `src/app/api/runner/v1/session/connect/route.ts`
- Create: `tests/unit/awop-07-12-r6-runner-authentication.test.ts`
- Create: `tests/integration/awop-07-12-r6-runner-authentication.test.ts`

**Interfaces:**
- Consumes: Task 2 contract、既存Pairing transaction、`HmacKeyResolver`、Runner／RunnerSession／RestoreGeneration model。
- Produces: `RunnerAuthentication.issueCredential`、`handleCredentialLifecycle`、`connectSession`、`verifyRequest`。

- [ ] **Step 1: Credential非保存と旧Session拒否Testを書く**

```ts
test("registration stores a digest and returns the credential once", async () => {
  const first = await registration.register(pairingRequest);
  assert.match(first.credential, /^[A-Za-z0-9_-]{43}$/u);
  assert.equal(await databaseContains(first.credential), false);
  await assert.rejects(() => registration.register(pairingRequest), hasCode("RUNNER_REGISTRATION_REAUTHENTICATION_REQUIRED"));
});

test("reconnect closes the old session", async () => {
  await authentication.connectSession(connectRequest("session-1"), credential);
  await authentication.connectSession(connectRequest("session-2"), credential);
  assert.equal(await sessionStatus("session-1"), "CLOSED");
  assert.equal(await sessionStatus("session-2"), "CONNECTED");
});
```

- [ ] **Step 2: Testを実行して未実装失敗を確認する**

Run: `npm run build:control-plane-tests`

Expected: FAIL。modelまたはauthentication module不在。

- [ ] **Step 3: 最小Schemaを追加する**

```prisma
model RunnerDeviceCredential {
  credentialId       String    @id @map("credential_id")
  runnerId            String    @map("runner_id")
  controlServerOrigin String    @map("control_server_origin")
  digestVersion       Int       @map("digest_version")
  credentialDigest    String    @map("credential_digest")
  status              String
  rotationHandle      String?   @map("rotation_handle")
  issuedAt            DateTime  @map("issued_at") @db.Timestamptz(3)
  expiresAt           DateTime  @map("expires_at") @db.Timestamptz(3)
  revokedAt           DateTime? @map("revoked_at") @db.Timestamptz(3)
  version             Int       @default(0)
  runner              Runner    @relation(fields: [runnerId], references: [runnerId], onDelete: Restrict)
  @@index([runnerId, status, expiresAt])
  @@map("runner_device_credentials")
}
```

Target bindingへ`assignedRunnerId`と`repositoryRunnerBindingId`、handoffへ`dispatchAttemptId`、`claimedRunnerId`、`claimedRunnerSessionId`、`claimedRestoreGeneration`、`claimedAt`、`claimExpiresAt`も同じMigrationで追加する。平文Credential、Token、raw request列は追加しない。

- [ ] **Step 4: 1個のauthentication adapterを実装する**

```ts
export interface RunnerAuthentication {
  issueCredential(input: RunnerCredentialIssueInput): Promise<RunnerRegistrationCredentialEnvelope>;
  handleCredentialLifecycle(input: AuthenticatedCredentialLifecycleInput): Promise<RunnerCredentialLifecycleResponse>;
  connectSession(input: AuthenticatedSessionConnectInput): Promise<RunnerSessionConnectResponse>;
  verifyRequest(material: unknown, session: unknown): Promise<RunnerProjectScopePrincipalVerification>;
}
```

発行は`randomBytes(32).toString("base64url")`、保存は専用purpose/versionのHMAC digestだけにする。Pairing消費、Runner作成、digest作成は同じtransactionに置く。renewalは既存lifecycleの順序どおりreplacement準備→Keychain保存確認→旧Credential失効とし、失敗時は旧Credentialを残す。Session connectはcurrent Restore GenerationをServer側で読み、同じRunnerの旧Sessionを閉じて新Sessionを作る。

- [ ] **Step 5: 3個の薄いRouteを実装する**

Routeはheader／body parse、adapter呼出し、固定HTTP responseだけを担当する。Credential、DB query、rotation state machineをRouteへ置かない。

- [ ] **Step 6: Unit／DB Integrationを通す**

Run: `npm run db:validate && npm run db:generate && npm run build:control-plane-tests && npm run typecheck:control-plane-tests`

Run: `node --env-file-if-exists=.env --test dist/control-plane-tests/tests/unit/awop-07-12-r6-runner-authentication.test.js dist/control-plane-tests/tests/integration/awop-07-12-r6-runner-authentication.test.js`

Expected: PASS、0 skipped。expiry、revocation、response loss、rotation rollback、旧Session、generation不一致を含む。

- [ ] **Step 7: commitする**

```bash
git add prisma src/control-server/runner-transport src/control-server/persistence/runner-registration.ts src/app/api/runner tests
git commit -m "feat: authenticate runner transport"
```

### Task 4: 既存handoff repositoryへclaim／result HTTP境界を追加する

**Files:**
- Modify: `src/control-server/workflow/finalizer/remote-cancel-target-binding.ts`
- Modify: `src/control-server/persistence/remote-cancel-target-binding-repository.ts`
- Modify: `src/control-server/persistence/remote-cancel-handoff-repository.ts`
- Create: `src/control-server/runner-transport/remote-cancel-transport.ts`
- Create: `src/app/api/runner/v1/remote-cancel/claim/route.ts`
- Create: `src/app/api/runner/v1/remote-cancel/results/route.ts`
- Modify: `src/control-server/workflow/finalizer/remote-cancel-production-composition.ts`
- Delete: `src/control-server/workflow/finalizer/remote-cancel-handoff-dispatcher.ts`
- Modify: `src/control-server/workflow/finalizer/index.ts`
- Modify: `src/auth/server-runtime-owner.ts`
- Modify: `src/instrumentation.ts`
- Modify: `tests/unit/auth-server-runtime-owner.test.ts`
- Modify: `tests/integration/awop-07-12-r1-cancel-review-durable-handoff.test.ts`
- Create: `tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts`
- Create: `tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts`

**Interfaces:**
- Consumes: verified principal、Task 2 claim/result contract、既存handoff／terminal transaction。
- Produces: `RemoteCancelTransport.claim(principal)`と`acceptResult(principal, result)`。

- [ ] **Step 1: claim／stale Result Testを書く**

```ts
test("one concurrent claim wins and an old attempt cannot report", async () => {
  const [left, right] = await Promise.all([
    transport.claim(currentPrincipal),
    transport.claim(currentPrincipal),
  ]);
  assert.deepEqual([left.status, right.status].sort(), ["CLAIMED", "EMPTY"]);
  const claimed = left.status === "CLAIMED" ? left : right;
  await assert.rejects(
    () => transport.acceptResult(currentPrincipal, resultFor("old-attempt")),
    hasCode("REMOTE_CANCEL_RESULT_STALE"),
  );
  assert.equal(await evidenceCount(), 0);
  assert.equal(claimed.status, "CLAIMED");
});
```

別Runner、Task Assignee不一致、inactive binding、旧Session、generation不一致、Close未確認Delete、結果digest不一致も副作用なしで拒否する。

- [ ] **Step 2: Testを実行して未実装失敗を確認する**

Run: `npm run build:control-plane-tests`

Expected: FAIL。dispatch列またはtransport module不在。

- [ ] **Step 3: Target bindingへserver-owned routingを保存する**

Task 3で追加済みの列へ、旧Executionからstable runner IDだけを取得して保存する。Task Assigneeとactive RepositoryRunnerBindingを同じtransactionで照合し、旧Session IDはコピーしない。

- [ ] **Step 4: 既存repositoryへatomic claimを追加する**

```ts
export interface RemoteCancelHandoffRepositoryPort {
  claimNext(input: RemoteCancelClaimRepositoryInput): Promise<RemoteCancelHandoffRecord | null>;
  recordRunnerResult(input: RemoteCancelRunnerResultInput): Promise<RemoteCancelHandoffRecord>;
}
```

`SELECT ... FOR UPDATE SKIP LOCKED`で1件を選び、同じoperation ID／payload digestのまま新しいdispatch attemptを保存する。期限前の`SENT`は再配布せず、期限後だけ新attemptに置換する。

- [ ] **Step 5: ResultとEvidenceを既存transactionへ統合する**

`recordRunnerResult()`はcurrent attempt、Credential、Runner、Session、generation、Membership、binding、sequence、digestを再確認する。`SUCCEEDED`時だけsafe observationからServer-owned Evidence ID／digestを作成し、既存`recordResult`／`applyRemoteTerminalIfReady`と同じtransactionで確定する。Client発行Evidence IDはcontractで受け取らない。

- [ ] **Step 6: 2個の薄いRouteと既存composition getterを追加する**

`claim/route.ts`と`results/route.ts`はTask 3のauthenticationとこのtransportだけを呼ぶ。既存`AuthServerRuntimeOwner`には新しい汎用ownerを作らず、同じPrismaClientで作成した`RemoteCancelTransport` getterだけを追加する。既存push dispatcherは利用側がなくなった時点で削除し、互換wrapperは残さない。

- [ ] **Step 7: Unit／DB／Route Testを通す**

Run: `npm run db:validate && npm run db:generate && npm run build:control-plane-tests && npm run typecheck:control-plane-tests`

Run: `node --env-file-if-exists=.env --test dist/control-plane-tests/tests/unit/awop-07-12-r6-remote-cancel-transport.test.js dist/control-plane-tests/tests/integration/awop-07-12-r6-remote-cancel-transport.test.js`

Expected: PASS、0 skipped。Close→Delete順序、duplicate、claim期限競合、old attempt、後発Merge、Evidence rollback、terminal transactionを含む。

- [ ] **Step 8: commitする**

```bash
git add prisma src/control-server src/app/api/runner src/auth src/instrumentation.ts tests
git commit -m "feat: expose remote cancel runner routes"
```

### Task 5: Runnerへ最小HTTPS pull loopとFinalizerを追加する

**Files:**
- Create: `remote-cancel-http.ts`
- Create: `remote-cancel-finalizer.ts`
- Create: `runner-registration-state.ts`
- Modify: `cli.ts`
- Modify: `main.ts`
- Create: `tests/unit/awop-07-12-r6-remote-cancel-http.test.ts`
- Create: `tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts`
- Create: `tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts`

**Interfaces:**
- Consumes: Task 2 contract、既存Keychain store／Credential lifecycle／Operation Journal／Repository binding／Git helper／AWOP-owned state directory。
- Produces: `RemoteCancelHttpClient`、`RemoteCancelFinalizer`、safeな`RunnerRegistrationState`。

- [ ] **Step 1: Credential非開示とRemote再実行防止Testを書く**

```ts
test("registration stores the credential and returns only the safe binding", async () => {
  const result = await client.register(pairingRequest);
  assert.deepEqual(Object.keys(result).sort(), ["controlServerOrigin", "ownerUserId", "runnerId", "status"]);
  assert.doesNotMatch(JSON.stringify(result), /credential|token/iu);
});

test("already closed and already absent do not execute a mutation", async () => {
  assert.equal((await finalizer.execute(closeCommand)).status, "SUCCEEDED");
  assert.equal((await finalizer.execute(deleteCommand)).status, "SUCCEEDED");
  assert.equal(processRunner.mutationCalls, 0);
});
```

- [ ] **Step 2: Testを実行して未実装失敗を確認する**

Run: `npm test`

Expected: FAIL。新module不在。

- [ ] **Step 3: 1個のHTTP client moduleを実装する**

```ts
export interface RemoteCancelHttpClient {
  register(request: PairingClientRequest): Promise<RunnerRegistration>;
  inspectCredential(input: CredentialAuthorityInput): Promise<CredentialAuthorityDecision>;
  connectSession(input: RunnerSessionConnectInput): Promise<RunnerSessionConnectResponse>;
  claim(session: RunnerSessionConnectResponse): Promise<RemoteCancelClaimResponse>;
  sendResult(session: RunnerSessionConnectResponse, result: RemoteCancelResult): Promise<void>;
}
```

固定5 pathだけを使い、`fetch`とfinite timeoutを注入する。CredentialはAuthorization headerのlocal値だけに置く。registration responseは既存Keychain storeへ保存成功後にsafe `RunnerRegistration`へ変換する。既存`CredentialLifecycleAuthority`の5 method（`inspect`、`verifyReplacement`、`finalizeCredentialRevocation`、`abortCredentialRotation`、`resolveCredentialRotation`）は同moduleから`credentials` Routeへ写像し、新しいlifecycleを作らない。

- [ ] **Step 4: safe registration stateを保存する**

```ts
export type RunnerRegistrationState = Readonly<{
  version: 1;
  runnerId: RunnerId;
  ownerUserId: string;
  controlServerOrigin: string;
}>;
```

CredentialをKeychainへ保存した後だけ、AWOP-owned state directoryへこの4 fieldを原子的に保存する。modeはowner read/writeに限定し、Credential、Keychain query、Repository pathを含めない。Direct startupはこのstateからKeychain identityを復元する。

- [ ] **Step 5: 1個のFinalizer moduleを実装する**

```ts
export interface RemoteCancelFinalizer {
  execute(command: RemoteCancelCommand): Promise<RemoteCancelResult>;
}
```

既存Repository bindingからlocal path／remote nameを解決し、既存Operation Journalへintentを書いた後だけ注入`execFile`を呼ぶ。Closeは`gh pr view --json state,headRefOid,baseRefName`でprobeし、必要な場合だけ`gh pr close`する。Deleteは`git ls-remote`でOIDを照合し、必要な場合だけ`execFile("git", ["push", approvedRemoteName, "--delete", validatedBranch])`を実行する。moved OID、merged PR、確認不能は`UNKNOWN`または`REJECTED`にする。raw outputはparse後に破棄する。

- [ ] **Step 6: mainへ1個のlightweight loopを接続する**

`runRunnerProductionEntrypoint()`の既存lifetimeへ、Credential確認→Session connect→未送信Result再送→1件claim→Finalizer→Result送信のloopを追加する。引数なしの`runRunnerMain()`はsafe registration stateとKeychain itemがある場合にこのloopを構成し、Task receiptを`PAUSED`のままCancel cleanupだけを実行する。登録stateまたはCredentialがなければ既存`DISABLED/RELEASE_BLOCKER`を維持する。Task execution slotを使わず、dispose時にtimerとrequestをabortする。

- [ ] **Step 7: Unit／Integration Testを通す**

Run: `npm run typecheck && npm test && npm run test:integration && git diff --check`

Expected: 全成功。Keychain保存失敗、timeout、旧Session、already closed／absent、moved OID、通知喪失後restartを含み、外部Network／GitHub接続は0件。

- [ ] **Step 8: commitする**

```bash
git add remote-cancel-http.ts remote-cancel-finalizer.ts runner-registration-state.ts cli.ts main.ts tests
git commit -m "feat: run remote cancel finalizer over HTTPS"
```

### Task 6: 実RouteとRunner adapterを通すIntegration Testを追加する

**Files:**
- Create: `tests/integration/awop-07-12-r6-production-remote-cancel.test.ts` in `awop-control-plane`
- Modify: `tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts` in `awop-runner`

**Interfaces:**
- Consumes: Control Planeの実Route `POST`、Runnerの実HTTP client／Finalizer、protocol contract。
- Produces: registration→session→claim→Close→result→Delete→result→terminalの受入Evidence。

- [ ] **Step 1: Control Plane側に実Route Testを書く**

```ts
test("production routes converge an unintegrated cancellation", async () => {
  const registration = await POST_REGISTER(pairingRequest());
  const session = await POST_SESSION(connectRequest(registration));
  const close = await POST_CLAIM(authenticated(session));
  await POST_RESULT(authenticated(session, closedResult(close)));
  const deletion = await POST_CLAIM(authenticated(session));
  await POST_RESULT(authenticated(session, absentResult(deletion)));
  assert.equal(await taskState(), "CANCELED");
  assert.equal(await reservationState(), "RELEASED");
});
```

TestはRoute `POST`へ実`Request`を渡し、owner内部methodを直接呼ばない。

- [ ] **Step 2: Runner側loop Testを実Route互換fixtureへ更新する**

注入fetchはTask 2 serializer／parserを通るRoute-compatible fixtureを呼び、CloseとDeleteの2 cycle、Result notification loss、restart時probeを確認する。Control Plane Sourceはimportしない。

- [ ] **Step 3: 両RepositoryのIntegration Testを通す**

Control Plane:

`npm run build:control-plane-tests && node --env-file-if-exists=.env --test dist/control-plane-tests/tests/integration/awop-07-12-r6-production-remote-cancel.test.js`

Runner:

`npm run typecheck && npm test && npm run test:integration`

Expected: 全成功、Control Plane DB Testは0 skipped、実GitHub接続なし。

- [ ] **Step 4: Test commitを作る**

Control Plane:

```bash
git add tests/integration/awop-07-12-r6-production-remote-cancel.test.ts
git commit -m "test: cover production remote cancel route"
```

Runner:

```bash
git add tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts
git commit -m "test: cover remote cancel production loop"
```

### Task 7: 固定dependency、全体検証、PR更新を完了する

**Files:**
- Modify: `package.json` and `package-lock.json` in `awop-runner`
- Modify: `package.json` and `package-lock.json` in `awop-control-plane`
- Modify: `implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-12-R6-production-remote-cancel-transport.md`

**Interfaces:**
- Consumes: Protocol、Runner、Control Planeの完成commit。
- Produces: 固定Protocol commit、green CI、新規Protocol／Runner PR、更新済みControl Plane PR #56。

- [ ] **Step 1: Protocol dependencyを固定commitへ更新する**

各Consumer worktreeで、Task 2の`git rev-parse HEAD`が返した40文字SHAを次の`AWOP_PROTOCOL_SHA`へ入れ、dependencyとlockfileを更新する。floating branchを使わない。

```bash
AWOP_PROTOCOL_SHA=0123456789abcdef0123456789abcdef01234567
npm install "@awop/protocol=git+ssh://git@github.com/ka-akehi/awop-protocol.git#${AWOP_PROTOCOL_SHA}"
```

Run: `git diff -- package.json package-lock.json`

Expected: 両fileだけが同じ40文字commitを指す。上記SHA例は実行時のTask 2実SHAに置き換わる。

- [ ] **Step 2: Protocol最終検証を実行する**

Run: `npm run typecheck && npm test && npm pack --dry-run && git diff --check`

Expected: 全成功。

- [ ] **Step 3: Runner最終検証を実行する**

Run: `npm run typecheck && npm test && npm run test:integration && npm run build && git diff --check`

Expected: 全成功。macOS native buildは既存warning以外のfailureなし。

- [ ] **Step 4: Control Plane最終検証を実行する**

Run: `npm run db:validate && npm run db:generate && npm run check && git diff --check`

Expected: 全成功。必須DB Integrationは0 skipped。

- [ ] **Step 5: dependency更新をcommitする**

RunnerとControl Planeで`package.json`と`package-lock.json`だけをstageし、commit messageを`build: pin remote cancel protocol`とする。

- [ ] **Step 6: BranchをpushしてPRを作成・更新する**

ProtocolとRunnerは専用branchをpushして新規PRを作成する。Control Planeは`coordination/awop-07-12-parent-20260917`へpushしてPR #56を更新する。Merge、Force Push、実GitHub Remote操作Testは行わない。

- [ ] **Step 7: CIを確認する**

Protocol／Runner worktree: `gh pr checks "$(git branch --show-current)" --watch`

Control Plane worktree: `gh pr checks 56 --watch`

Expected: 必須checkがsuccess。

- [ ] **Step 8: TicketへEvidenceを記録する**

Repository相対Path、commit SHA、PR番号、検証command、Test件数、DB Integrationの0 skip、残るDeploy Gateを記録する。Credential値、Raw Log、ローカル絶対Path、完全Diffは記録しない。

- [ ] **Step 9: Evidence更新をcommitする**

```bash
git add implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-12-R6-production-remote-cancel-transport.md
git commit -m "docs: record remote cancel transport evidence"
```
