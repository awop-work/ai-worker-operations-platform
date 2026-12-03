# AWOP-05-05-C0: Runner Transport・Session契約

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.3、8.4、8.6
- 対応AC：AC-08、AC-21
- 親チケット：AWOP-05-05
- 依存：AWOP-05-03-D2-R1〜R6、AWOP-05-04、IP-01のRunner通信契約

## Write Scope

- `src/local-runner/transport-session.ts`
- `tests/unit/awop-05-05-transport-session.test.ts`
- `tests/integration/awop-05-05-transport-session.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-05-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/main.ts`、`src/local-runner/credential-lifecycle.ts`、Credential Store／Keychain、`src/control-server/authorization/project-scope-runner.ts`、Schema／Migration、Heartbeat／Lease、Execution枠／Queue、AI CLI／Task起動経路、既存Shared Envelope、`package.json`、Ticket statusは変更しない。C0は既存のCredential／Project権限検証PortとVersioned Envelopeを利用し、実HTTPS／WSS wire、外部Service、実Credential、Developer ID署名、notarization、永続的な利用者環境変更は追加しない。

## 目的

Runnerを認証済みのVersion付きTransportへ接続し、再接続ごとに新しいRunner Session IDを払い出して旧Sessionを無効化する。

## AWOP-05-03-D2との境界契約（2026-09-01確定）

- C0は認証済みVersion付きTransport、Runner Session ID、旧Sessionの拒否を所有し、Credentialの期限・更新・Keychain CRUD・再認証PolicyはD2へ委譲する。C0はD2のTTLやCredential値を再実装・保存しない。
- C0がD2へ渡すBinding、Credentialの現在性、Project権限、Restore GenerationはServer側で検証済みの結果に限る。Client指定のRunner／Owner／Project IDやKeychain item単独を認証根拠にしない。
- D2が期限切れ、Server失効、Runner削除、権限喪失、Generation不一致、Keychain不在・拒否を`PAUSED`または再認証要求へ変換した場合、C0は接続中のCommand、Result、Event、Artifact、Git操作報告を拒否する。Heartbeatまたは安全な状態表示を許可する場合も、Domain処理の認可や再開根拠には使わない。
- 再認証後は同じRunner IDを維持し、新しいSession IDを発行して旧SessionのCommandとResultを拒否する。Credential更新、再認証、Generation照合が完了するまで、Taskの自動再開、別Runnerへの自動移行、外部副作用を許可しない。
- 実際のHTTPS／WSS Header・Frame、失効通知Wire、Heartbeat・Leaseの時間制御はIP-01／C1の所有範囲に残す。共有境界は既存Versioned Envelopeと安定したCredential理由Codeを使い、Credential値、Keychain query、OS Error、絶対Path、Raw Payloadを含めない。

### Credential rotationの境界契約（2026-09-01確定）

- Renewal replacementでは、Server／C0がRunner／Owner／Origin／最新権限を認証してからdurableなrotation transactionを作成し、非Secretの`rotationHandle`と検証済みreplacement metadataを`verifyReplacement()`の結果へ含める。旧Credentialの失効はこの検証段階で実行しない。
- D2が新CredentialをKeychainへ保存した後、C0は同じ`rotationHandle`、Keychainに現在保存されたreplacement Credential、Restore Generationを使う`finalizeCredentialRevocation()`を呼び出す。Finalizeは同じhandleの完了済み要求を成功として扱うidempotentな境界にする。
- Runnerの再接続／currentness確認では、未完了rotationの同じhandleを返す。D2がKeychainの現在CredentialとAuthority metadata／handleを照合してFinalizeを完了するまで、C0は`AVAILABLE`への復帰、Session発行、Command／Result／Event／Artifact／Git操作報告などのDomain処理を許可しない。
- C0／ServerはCredential plaintext、Keychain query、OS Error、絶対Pathをdurable transaction、共有結果、Log、Auditへ保存・出力しない。失効Wireはこの認証済みPortへ接続し、同じ入力の再送で重複した失効副作用を発生させない。

### Credential rotation phaseとterminal resolution（2026-09-01確定）

- `verifyReplacement()`で作成したdurable rotationは、Keychainへのreplacement保存が確認される前の`PREPARED`と、保存後に旧Credential失効が未完了の`PENDING_FINALIZE`を区別する。`verifyReplacement()`は非Secret `rotationHandle`と`PREPARED` phaseを返し、この段階では旧Credentialを失効させない。
- C0／Serverはrotation phase、handle、Binding、再送を識別する非Secret transaction情報だけをdurableに保持し、Credential plaintextやmetadataをDB・Local state・Log・Auditへ保存しない。replacement metadataは認証済みの呼出結果へ必要な範囲で返すが、永続化された回復根拠にはしない。
- D2がKeychain replacementを保存した後のFinalize要求は、Server側でreplacement保存確認を認証してから`PENDING_FINALIZE`へ進め、旧Credential失効を実行する。要求が届かず再接続された`PREPARED`は、D2が旧CredentialをFinalizeへ渡さず`abortCredentialRotation()`を呼べるようにする。abortは同じhandleでidempotentに処理し、replacement保存未確認なら旧Credentialを次のfresh rotationに使える状態として扱う。
- `PENDING_FINALIZE`でreplacementが期限切れ、Keychain itemが消失、またはRunner失効・権限喪失・Generation不一致になった場合は、D2が`resolveCredentialRotation()`を同じhandleで呼び出す。Server／C0は旧Credentialを有効なまま残さないterminal resolution（必要なら旧・replacement双方の失効）を完了し、handleをterminalとして扱う。成功ACK前にD2／C0は`AVAILABLE`、新Session、Command／Result／Event／Artifact／Git操作報告を許可しない。
- Finalize／abort／terminal resolutionはいずれも同じhandleと再送識別子でidempotentに扱い、未確認のKeychain状態や旧Credentialを根拠に失効を先行させない。D2はphase不在・不正・不整合をfail-closedにする。

### Authority I/Oの非同期境界（2026-09-01確定）

- C0のHTTPS／WSS adapterは非同期I/Oとして`inspect()`、`verifyReplacement()`、Finalize、abort／terminal resolutionの認証済み結果を取得する。同期blocking bridgeでNetwork ACKを偽装しない。
- AWOP-05-03-D2-R4で`CredentialLifecycleAuthority`とD2の各入口をawait可能なPortへ揃え、Finalize／terminal resolutionのACK完了後だけKeychain後続処理、`AVAILABLE`、Session発行、Domain処理へ進む。R4完了前にC0実装を開始しない。

### R5/R6 review follow-up contract（2026-09-01確定）

- `PREPARED`のrotationに対しては、D2がKeychainへ保存したreplacementと同じ`rotationHandle`および認証済みmetadataを使うFinalize要求を受け付け、Server側でreplacement保存済みを確認してから旧Credentialの失効と`PENDING_FINALIZE`／完了への遷移を行う。Keychainが旧Credentialのままなら、同じhandleのabortだけを許可する。phaseだけを根拠にabortしてはならない。
- FinalizeがServer側で完了した後にACKが失われても、同じ`rotationHandle`、replacement Credential、Restore Generationによる再送を成功として扱う。currentness応答からactive rotationが消えた後も、完了／再送判定に必要な非Secret handle状態だけを保持し、Credential plaintext・metadataは保持しない。
- 同一Runnerのactive rotationはServer／C0側でも重複作成せず、同一入力の再送は同じ結果へidempotently収束させる。D2側のlifecycle入口も一つのRunner instance内で同時に状態をcommitしない。
- C0 Authority adapterの各Promiseはadapterが定める有限のnetwork deadline内にresolveまたはrejectする。timeout／cancellationはCredential値、Raw Error、Network payloadを含まない拒否へ収束させ、D2はrejectを`CREDENTIAL_UNAVAILABLE`等の安定理由Codeとして扱う。D2はC0のnetwork timeoutを再実装しない。

## 対象

- [x] HTTPSまたはWSSのRunner接続を実装する
- [x] Schema Version交渉を実装する
- [x] 再接続ごとに新しいRunner Session IDを発行する
- [x] 旧SessionのCommandとResultを拒否する
- [x] Credential失効とProject権限喪失をSession境界へ反映する
- [x] Renewal replacementのdurable rotation transaction、非Secret handle、Keychain保存後のidempotent FinalizeをD2境界へ接続する
- [x] 再接続／currentnessで未完了rotation handleを返し、Finalize完了前のSession発行とDomain処理を拒否する
- [x] `PREPARED`／`PENDING_FINALIZE`を区別し、Keychain保存前のabortと、expiry／item消失／恒久失効時のterminal resolutionをD2境界へ接続する
- [x] Authorityの非同期ACKをD2のawait可能なPortへ接続し、同期blocking bridgeなしでFinalize／terminal resolution完了前の処理を拒否する
- [x] 保存済みreplacementを持つ`PREPARED`の再接続確認と、Server側で完了済みのFinalize ACK再送をD2境界へ接続する
- [x] Authority adapterのbounded settle／timeout rejectionと、同一Runnerのactive rotation重複防止をD2境界へ接続する
- [x] 重複接続とstale Sessionを安全に処理する

## 対象外

- Heartbeat／Lease interval制御
- 重いExecution枠、Secret Scanner Queue
- Secret検査、Artifact送信、Server側OFFLINE判定

## 受け入れ条件

- [x] Version付き認証済みSessionでRunnerが接続する
- [x] 再接続後のSession IDが変わる
- [x] 旧SessionのCommandとResultを受け付けない
- [x] Credential失効またはProject権限喪失後に処理を継続しない
- [x] 未完了rotationのhandleを再接続時に返し、D2のFinalize成功後だけ新SessionとDomain処理を許可する
- [x] `PREPARED`の再接続では旧Credentialを失効させずabortでき、`PENDING_FINALIZE`のterminal resolution成功後は旧Credentialを有効なまま残さない
- [x] async Authority ACKが完了するまで、D2のKeychain後続処理、`AVAILABLE`、Session発行、Domain処理を許可しない
- [x] 保存済みreplacementを持つ`PREPARED`はabortせずFinalize／confirmへ進み、旧Credentialのままの`PREPARED`だけをabortできる
- [x] Finalize成功後のACK消失を同一handleで再送でき、bounded timeout rejection時は`AVAILABLE`へ進まない

## 検証

- [x] Unit Test：Session ID、Version交渉
- [x] Integration Test：接続、再接続、失効
- [x] 旧Session、重複接続、不正Versionの否定Test
- [x] rotation handleの永続化、再接続時の復元、idempotent Finalize、Finalize前の処理拒否のTest
- [x] `PREPARED`／`PENDING_FINALIZE`、Keychain保存前失敗、expiry／item消失／恒久失効のterminal resolution Test
- [x] async Authorityの遅延ACK、拒否、例外、再送とD2 fail-closed境界のTest
- [x] 保存後crash、Finalize ACK loss、active rotation重複、timeout rejectionのTest

## 実装メモ

IP-01のRunner通信契約を再利用し、独自Envelopeを追加しない。C1がHeartbeatとLeaseをこのSessionへ接続する。
