# AWOP-05-05-C0: Runner Transport・Session契約

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.3、8.4、8.6
- 対応AC：AC-08、AC-21
- 親チケット：AWOP-05-05
- 依存：AWOP-05-03-D2-R1／R2、AWOP-05-04、IP-01のRunner通信契約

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

## 対象

- [ ] HTTPSまたはWSSのRunner接続を実装する
- [ ] Schema Version交渉を実装する
- [ ] 再接続ごとに新しいRunner Session IDを発行する
- [ ] 旧SessionのCommandとResultを拒否する
- [ ] Credential失効とProject権限喪失をSession境界へ反映する
- [ ] Renewal replacementのdurable rotation transaction、非Secret handle、Keychain保存後のidempotent FinalizeをD2境界へ接続する
- [ ] 再接続／currentnessで未完了rotation handleを返し、Finalize完了前のSession発行とDomain処理を拒否する
- [ ] 重複接続とstale Sessionを安全に処理する

## 対象外

- Heartbeat／Lease interval制御
- 重いExecution枠、Secret Scanner Queue
- Secret検査、Artifact送信、Server側OFFLINE判定

## 受け入れ条件

- [ ] Version付き認証済みSessionでRunnerが接続する
- [ ] 再接続後のSession IDが変わる
- [ ] 旧SessionのCommandとResultを受け付けない
- [ ] Credential失効またはProject権限喪失後に処理を継続しない
- [ ] 未完了rotationのhandleを再接続時に返し、D2のFinalize成功後だけ新SessionとDomain処理を許可する

## 検証

- [ ] Unit Test：Session ID、Version交渉
- [ ] Integration Test：接続、再接続、失効
- [ ] 旧Session、重複接続、不正Versionの否定Test
- [ ] rotation handleの永続化、再接続時の復元、idempotent Finalize、Finalize前の処理拒否のTest

## 実装メモ

IP-01のRunner通信契約を再利用し、独自Envelopeを追加しない。C1がHeartbeatとLeaseをこのSessionへ接続する。
