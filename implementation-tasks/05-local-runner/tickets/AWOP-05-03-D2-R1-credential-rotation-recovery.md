# AWOP-05-03-D2-R1: Credential rotationの再起動回復

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（PRレビュー追補）
- 種別：受入レビュー追補
- 対応要件：`requirements/05-local-runner.md` 8.1、8.4、8.6、`requirements/10-deployment-and-quality.md` 18.3
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 対象Ticket：AWOP-05-03-D2
- 依存：AWOP-05-03-D2、AWOP-05-05-C0の確定済み境界契約

## 目的

Keychainへの新Credential保存後、旧Credential失効要求の前にRunner processが再起動しても、旧Credentialの失効待ちを失わず、認証済みAuthorityのidempotentなFinalizeを再実行できるContractを追加する。

Server／C0側がrotation transactionと非Secretのrotation handleを耐久化し、再接続時に未完了rotationを返す。D2はそのPortを受け取り、Credential plaintextやmetadataをKeychain外へ永続化せず、失効完了まで`AVAILABLE`へ遷移させない。

## Write Scope

- `src/local-runner/credential-lifecycle.ts`
- `tests/unit/awop-05-03-credential-lifecycle.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-03-D2-R1/`（新規Summaryのみ）

## 対象

- [x] Authorityのreplacement検証結果に、認証済みServerが発行した非Secretのrotation handleを含め、失効Finalize Portで受け取れるようにする
- [x] Authorityの再接続／currentness結果から未完了rotation handleを復元し、Keychainの現在Credentialを確認した後にidempotentな旧Credential失効Finalizeを再試行する
- [x] 同一process内の失効失敗再試行とprocess再起動後の復元再試行で、失効完了前の`PAUSED`／fail-closed境界を維持する

## 対象外

- Credential plaintext、Credential metadata、Keychain queryのLocal state／DB／Logへの保存
- Server側rotation transactionのSchema／Migration、HTTPS／WSS、Runner Session、失効Wireの実装
- Backup／Restore実行、実macOS Keychain Evidence、PR Merge

## 受け入れ条件

- [x] Keychain update成功前に旧Credential失効Finalizeを要求せず、update失敗時は旧Credentialを失効しない
- [x] process再起動後、Authorityが返す未完了rotation handleとKeychainの新Credentialを使って旧Credential失効Finalizeを再実行し、成功後だけ`AVAILABLE`へ遷移する
- [x] 再起動後のFinalize失敗時は`PAUSED`／`CREDENTIAL_UNAVAILABLE`へ留まり、次のLifecycle生成または再接続で同じrotationを再試行できる
- [x] rotation handle以外のCredential plaintext／metadataを耐久化せず、handle不在・不正・Credential不一致はfail-closedにする
- [x] 旧Credential失効Finalizeは同じrotation handleに対してidempotentに扱えるAuthority Portとして表現される

## 検証

- [x] Unit Test：replacement検証→Keychain update→Finalizeの順序と、update失敗時のFinalize未実行
- [x] Unit Test：update成功後／Finalize前にLifecycleを再生成しても、Authorityの未完了rotation handleを検出してFinalizeを再実行する
- [x] Unit Test：再起動後Finalize失敗を`PAUSED`へ保持し、次のLifecycleで同一handleを再試行する
- [x] Unit Test：Credential plaintext／metadataがrotation stateへ保存されず、handle不在・不正・Credential不一致を拒否する
- [x] 変更PathのTypecheck、対象Lint、対象Unit Test、`git diff --check`

## 実装メモ

`CredentialLifecycleAuthority`はServer／C0が耐久化したrotation transactionを認証済みcurrentness結果へ反映するPortとする。D2でローカル耐久化StoreやSchema／Migrationを新設せず、Keychainの現在値とAuthorityのhandle／metadata一致を確認してからFinalizeする。旧Credential値は再起動回復用状態に含めない。

## Coordinator Review

2026-09-01、PR #62の最新Reviewで、D2が`#pendingRevocation`をprocess memoryだけに保持しているため、Keychain update成功後から旧Credential失効前のcrash／restartで失効待ちが消え、旧CredentialがServer側で有効なまま残り得ることが指摘された。`requirements/05-local-runner.md` 8.4／8.6、`requirements/10-deployment-and-quality.md` 18.3、およびD0の新Credential保存後旧Credential失効契約に照らして修正が必要と判定した。Credential plaintextをLocal stateへコピーせず、Server／C0の耐久化rotation handleとD2の再接続Finalize Portを追加する。

## Coordinator受入Evidence（2026-09-01）

- Worker-1の変更Pathは`src/local-runner/credential-lifecycle.ts`、`tests/unit/awop-05-03-credential-lifecycle.test.ts`、および本TicketのWrite Scope内の新規Summaryだけであることを確認した。再認証経路はrotation handleなしの既存契約へ戻され、handle／Finalizeはrenewalと再起動回復に限定されている。
- `CredentialLifecycleAuthority`へServer／C0の非Secret rotation handleとidempotentな`finalizeCredentialRevocation` Portを追加し、Localのpending stateにはhandleとRestore Generationだけを保持する。Keychainの新Credential確認、Authority metadata／handle一致、Finalize成功の順で`AVAILABLE`へ遷移する。
- update失敗時のFinalize未実行、Finalize失敗後の同一process retry、Lifecycle再生成後の同一handle retry、handle不在／不正／Credential不一致のfail-closedをUnit Testで確認した。再認証はhandleなしで成功し、Finalizeを呼ばない回帰Testも確認した。
- `npm run typecheck:runner`、`npm run typecheck:spikes`、`npm run build:runner:compiled`、`npm run build:spikes:compiled`、compiled Unit Test（24 passed／0 failed）、対象ESLint、`git diff --check`が成功した。runner native buildの既存Swift deprecated warningのみで、Repository-wide Full CheckはIntegration Gate／PR CIへ委譲する。
- Server／C0側のrotation transaction Schema／Migrationおよび実際のHTTPS／WSS失効Wireは本Ticketの対象外であり、C0統合時にこのPort契約へ接続する。実macOS Keychain EvidenceはD3へ委譲する。
