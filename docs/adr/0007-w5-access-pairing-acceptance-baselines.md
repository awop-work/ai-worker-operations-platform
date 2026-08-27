# ADR 0007: W5のProject権限、Runner Pairing、受け入れRegistry基準

- 状態: Accepted
- 日付: 2026-08-28
- 対象: AWOP-02-03、AWOP-05-02、AWOP-12-03
- 承認: 利用者のW5実装開始指示を受けたCoordinator決定
- 関連: [ADR 0002](./0002-database-table-definitions.md)、[ADR 0003](./0003-local-runner-safety-boundary.md)、[ADR 0004](./0004-correlation-transport-contract.md)、[ADR 0006](./0006-w4-project-membership-and-map-version-boundaries.md)

## 背景

W5ではProject単位のRole／操作権限、Local Runnerの初回Pairing、受け入れTestの実行Registryを実装する。各Explore／Decision Gateで候補を比較した結果、実装を始めるための最小基準をここで固定する。

このADRは、B-04（Artifact保持）、B-06（配布・署名）、B-07（外部Resource）、B-08（Runner時間値）を承認するものではない。外部サービス、Keychain、実macOS、実Mail、Staging、Remoteへの接続は別途承認が必要である。

## 決定

### 1. AWOP-02-03のRole／Permission基準

初期の有限Operation catalogは次の8項目とする。

`PROJECT_VIEW`、`PROJECT_SETTINGS_MANAGE`、`MEMBERSHIP_MANAGE`、`ROLE_PERMISSION_MANAGE`、`REQUEST_CREATE`、`TASK_VIEW`、`TASK_RECEIVE`、`TASK_EXECUTE`

既定Matrixは次のとおりとする。

| Role | 既定で許可するOperation |
| --- | --- |
| Project Admin | 8項目すべて |
| Member | `PROJECT_VIEW`、`REQUEST_CREATE`、`TASK_VIEW`、`TASK_RECEIVE`、`TASK_EXECUTE` |
| Viewer | `PROJECT_VIEW`、`TASK_VIEW` |

Project AdminはProjectごとに標準RoleのPermissionを変更できる。ただし、変更後も有効なProject Adminが少なくとも一人、`PROJECT_VIEW`、`PROJECT_SETTINGS_MANAGE`、`MEMBERSHIP_MANAGE`、`ROLE_PERMISSION_MANAGE`を持つことを同一Transactionで保証する。最後のAdminが管理経路を失う変更は`REJECT_NO_SIDE_EFFECT`とする。未知のRole、未知のOperation、欠落したPermission、Project不一致はfail-closedで拒否する。

`ProjectRole`と`ProjectRolePermission`を追加する前方Migrationを使う。既存Projectには3つの標準Roleと既定PermissionをBackfillし、既存MembershipのRole keyと整合させる。適用済みMigrationは変更せず、Project作成時のRole／Permission seedはProject作成Transactionに含める。

Role変更は既存の狭い`MembershipAuditAppendPort`へ渡す。Permission変更は別の狭いProject Permission Audit Portへ検証済み入力を渡し、AWOP-09-10のWriterへ接続できる形にする。AWOP-02-03は`AuditEvent`への直接Insert、Sequence、検索、閲覧認可を持たない。

RoleとCapability、Project認可とRunner／Task停止、Role基盤と各下流Operationの実処理は分離する。Capabilityの初期値（B-02）、RunnerのProject Binding、Task受領、全入口のScope適用は後続Ticketの責務である。

### 2. AWOP-05-02のPairing基準

PairingはOAuth Stateと別Purposeの専用Recordで耐久化する。Recordは平文Codeを持たず、照合用Digest、Digest version／Purpose、発行User、正規化したControl Server Origin、現在のRestore Generation、`issuedAt`、`expiresAt`、状態、`consumedAt`、楽観Versionを持つ。Project ID、Repository Path、AI CLI／Git Credential、Browser Cookieは持たない。

Pairing CodeはWebで認証されたOwner UserにServer側で紐付けるOwner-bound bearerとし、CLIはServer URLとCodeだけを送る。Clientが指定するOwner、Project、Runner IDは認証根拠にしない。発行時と消費時はServer側の注入UTC Clockを使い、`now < expiresAt`だけを有効とする。発行から10分後、使用後、改竄、異なるCanonical Origin、状態／Generation不一致は副作用なしで拒否する。Consumeは期待Version付きの原子的状態更新とする。

Runner IDはServerが初回登録時にOpaque値として発行する。登録結果はRunner ID、Owner、Canonical Control Server Originに結び付ける。再認証後のCredential、Keychain、LaunchAgent、Project／Repository Binding、Session、Heartbeat、Commandは後続Ticketへ残す。`status`は安全な登録状態のRead、`unregister`は履歴を残す論理失効とし、DB行のHard DeleteやKeychain操作は行わない。

W5のC0〜C2は交換Port、CLI、Server側登録Adapterと契約Testを実装する。実HTTP／WSSのEndpoint、Header／Frame、Session／Command、Retry／BackoffはIP-09／AWOP-05-05等の所有範囲で決める。Pairing消費後に応答が失われてもBlind Retryを行わず、保存済み登録結果の再取得または同一Transaction結果の再提示へ接続できる契約にする。

登録成功はAWOP-05-01のSafety Gate `ENABLED`、Project許可、Session接続、Task受領可能を意味しない。未検証のOS Credential／egress等が残る場合は既存の`DISABLED`／`RELEASE_BLOCKER`を維持する。

### 3. AWOP-12-03のRegistry基準

既存の`implementation-tasks/13-decisions/TRACEABILITY.md`にある24 canonical Test Case IDを唯一のIdentity Registryとして維持する。AC-01の2 Entryを含め、別のIdentity台帳は作らない。実行ごとのSanitized Evidenceは別Artifactとして保存し、RegistryからRepository相対Pathで参照する。補助Indexを作る場合も24 IDのProjectionに限定する。

Registryには既存列を維持したうえで、`Execution Class`、`Execution Entry`、`Pass Criteria`、`Test Data`、`Preconditions`、`Cleanup`、`Retest Scope`、`Failure Impact`、`Result`を追加する。分類は`AUTOMATED`、`REAL_MACOS`、`MANUAL`、結果は`PASS`、`FAIL`、`ERROR`、`NOT_RUN`とする。既存のEvidence State（`PLANNED`、`PARTIAL`、`EXECUTED`）とDecisionは別の意味として保持する。

Targetの受入候補は、対象に属する全Entryが同一Release Candidateで`PASS`、`EXECUTED`、有効なEvidence、Cleanup成功となった場合だけ成立する。`NOT_RUN`、`ERROR`、`FAIL`、Evidence欠落、未承認環境、Cleanup未確認、基準識別子不一致は`NOT_ACCEPTED`とし、構造Checkerや全体`npm test`の成功で代替しない。

EvidenceはSecret scan済みの構造化結果だけを扱い、Secret、Credential、Token、Raw Log、完全Diff、絶対Path、未加工Sessionを含めない。保持期間、容量、削除、暗号化、外部BackupはB-04／B-07の承認前に固定しない。実macOS／実Mail／外部Remoteの実行は対象・Data・承認済み環境が揃うまで`NOT_RUN`または`ERROR`として扱う。

## 影響

- AWOP-02-03はD0（契約／Schema）→D1（認可Read）→D2（Mutation／Audit）→D3（API／DB Integration）へ分割する。
- AWOP-05-02はC0（Pairing）→C1（CLI）→C2（Binding／契約統合）へ分割する。D0とC0は`prisma/schema.prisma`を共有するため同時実行しない。
- AWOP-12-03は既存Checker／Compiled Test runnerを拡張し、個別AC Test／Fixture／実環境EvidenceはAWOP-12-02〜12-08へ残す。
- W5の子Ticket、Test、EvidenceがこのADRの境界を超える場合は、実装を拡張せずCoordinatorへ返す。
