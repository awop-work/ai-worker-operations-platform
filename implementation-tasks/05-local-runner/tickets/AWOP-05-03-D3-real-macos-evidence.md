# AWOP-05-03-D3: 実macOS Keychain Evidence

- 状態：BLOCKED
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/05-local-runner.md` 8.1、8.6、`requirements/10-deployment-and-quality.md` 18.1、`requirements/13-decisions.md` B-06
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 依存：AWOP-05-03-D0〜D2、AWOP-05-03-D1-R6、B-06、承認済み実macOS環境

## 目的

D0〜D2をB-06 Revision 1で定めたApple Silicon／macOS 26.x、固定VersionのNode.js 24 runtime、必要権限の承認済み実macOS環境で検証し、実Keychain CRUD、否定系、Credential非開示、CleanupをRelease Evidenceとして残す。配布物の署名・notarization実行は本Ticketの実機Evidenceと別の明示承認Gateで扱う。

## Write Scope

- `tests/integration/awop-05-03-keychain.test.ts`
- `tests/unit/awop-05-03-credential-redaction.test.ts`
- `implementation-tasks/summaries/AWOP-05-03`

`package.json`、tsconfig、Compiled Test discovery、AWOP-12-03 Registryは共有ScopeとしてCoordinatorが別途一度だけ予約する。

## 対象

- [ ] 実Keychainのsave／get／atomic update／deleteとlocked／missing／途中Process停止を検証する
- [ ] 旧／失効Credential、Runner削除、Project権限喪失、Generation不一致を副作用なしで拒否する
- [ ] 再認証後のRunner ID維持、Log／Error／診断／EvidenceのCredential非含有、Test itemのCleanupを確認する
- [ ] B-06で承認された対応環境以外を成功Evidenceとして扱わず、未承認環境・未成立境界は`NOT_RUN`／`RELEASE_BLOCKER`へ倒す

## 対象外

Code Signing／notarization／install、LaunchAgent、Heartbeat／Lease、Git／AI CLI CredentialのAWOP-05-10 Evidence、Backup復元、横断E2E、UI。

## 受け入れ条件

- [ ] Test専用itemだけを使い、利用者の既定Keychainや実Credentialへアクセスしない
- [ ] Credential、Token、Pairing Code、Keychain query、絶対Path、Raw LogをEvidenceへ保存しない
- [ ] Cleanup失敗、未承認環境、未実行をPASSに変換しない

## 検証

- [ ] 承認済み実macOS Integration Test、障害注入、redaction Unit、Evidence Secret scan／構造検査、Cleanup

## 実行停止Gate

B-06の承認済み環境、署名Host、対応macOS／Node.js／権限、無害Fixture、Cleanup手順、Safe Evidence形式のいずれかが未承認ならKeychainを開かず、`NOT_RUN`／`RELEASE_BLOCKER`で停止する。

## Coordinator Review

2026-09-01、Attempt 5のReport、Summary、実差分、局所Validationを確認した。Login Keychain resolverの不整合は解消し、Coordinator側の契約準拠・読み取り専用ProbeではNative bridgeの不存在応答を確認できた。一方、固定Workerの承認済み実行コンテキストでは初回のmissing-item readが`CREDENTIAL_UNAVAILABLE`で停止し、実CRUD、障害注入、Cleanupへ到達していない。既存CredentialやTest itemは変更されていない。D3の実行停止Gateが要求する承認済みsigned Hostと利用可能なLogin KeychainコンテキストをWorkerから利用できないため、D3を`BLOCKED`と判定する。条件が整った後、同じunique testを再実行し、実CRUDとCleanupのPASSを確認するまで受入しない。

2026-09-02、Coordinatorは人が作成したDeveloper ID署名済みHostで、App Sandbox継承、Childの`com.apple.security.inherit`、Release版のdeep signature、HostからのChild起動（`sandbox-env=present`、`keychain-resolver=ok`、`exit=0`）を確認した。人から、既存Credentialに触れずTest専用unique itemだけを作成・更新・削除し、終了時にCleanupするD3検証の明示承認を取得した。D0〜D2、D1-R6、B-06の依存とSafe Evidence契約を再確認し、D3を`READY`へ戻して同じD3 unique CRUD／lifecycle／interruption／delete cleanup testを再Dispatchする。

2026-09-02、Attempt 6のReportとSummaryを確認した。ユーザー側の署名済みHost Probeは成功しているが、固定Workerの実行コンテキストからそのHostとLogin Keychain contextを利用する接続は成立しておらず、4つの承認markerも未設定だった。Workerはfail-closed gate、redaction Unit、対象Lint、Runner typecheck、`git diff --check`だけを成功させ、実Keychain CRUD／障害注入／Cleanupを実行していない。Keychain itemの作成・変更・削除はなく、これは作業途中ではなくD3の実行停止Gateに該当する外部実行コンテキスト待ちであるため、D3を`BLOCKED`へ戻す。固定Workerから署名済みHost内でD3の実テストを実行できる接続が成立するまで、承認markerの手動設定だけで再試行しない。

2026-09-02、Coordinatorは一時的なDeveloper ID署名済みHost／ChildへリポジトリのD3 Integration Test入口を接続し、HostからChild、Node.js 24、Jiti、native bridgeまでの起動を確認した。ChildのSandbox環境は成立したが、unique itemの最初のmissing readで`CREDENTIAL_UNAVAILABLE`となり、save／update／delete／障害注入／Cleanupには到達しなかった。失敗は保存処理前であり、既存CredentialおよびTest itemの作成・変更・削除はない。未承認のKeychain access groupを製品へ推測追加せず、署名Hostだけでは現行の指定Login Keychain境界を利用できないことを実測したため、D3は`BLOCKED`を維持する。承認済みのKeychain access設計またはLogin Keychainを利用できる別の実行Contextが確定するまで、markerだけの再試行と製品変更は行わない。

2026-09-02、開発中のため既存Login Keychain itemのMigrationは不要という明示承認を確認した。Data Protection Keychainへ切り替えるD1-R6追補Ticketを追加し、既存service／accountとCredential lifecycleを維持したまま、署名済みTarget・Entitlement・Provisioning境界を先に固定する。D1-R6の受入と承認済み実機Contextが成立するまで、D3のCRUD／Cleanupを再実行せず、D3は`BLOCKED`を維持する。

2026-09-02、D1-R6のReport、Summary、実差分、局所ValidationをCoordinatorが確認し、Data Protection Keychain adapterを受入した。実機の署名済みTarget／Entitlement／Provisioning、Data Protection Keychain CRUD／Lifecycle／interruption／Cleanup、およびD3 Integration helperの新Request shapeへの更新は未完了である。D3は、承認済みの署名済みHost／User contextと更新済みhelperが揃うまで`BLOCKED`を維持する。
