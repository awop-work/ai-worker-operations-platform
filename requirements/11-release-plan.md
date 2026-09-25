# 公開ベータ計画

[要件定義目次](../requirements-draft.md)

## 公開までの工程

```mermaid
flowchart TB
    P1["8/20-8/23<br/>基盤"]
    P2["8/24-8/30<br/>認証・Project・Staging"]
    P3["8/31-9/6<br/>Local Runner"]
    P4["9/7-9/13<br/>AI実行Workflow"]
    P5["9/14-9/20<br/>Map・競合・Human Gate"]
    P6["9/21-9/24<br/>統合・復旧・Feature Freeze"]
    P7["9/25-9/27<br/>Release Readiness"]
    P8["9/28-9/30<br/>公開ベータ・展示準備"]
    P9["10/1-10/7<br/>予備期間"]

    P1 --> P2 --> P3 --> P4 --> P5 --> P6 --> P7 --> P8 --> P9
```

## 19. ハッカソン向け公開ベータ <!-- awop-requirement-id: REQ-11-19 -->

### 19.1 期限と発表

- 主期限：2026年9月30日
- 予備期限：2026年10月7日
- 発表形式：持ち込みによるブース展示
- 提供形式：インターネットから接続できるWebサービス
- 初期Client：macOS
- AI CLI：Codex CLI
- Demo Repository：新規作成する小規模なTypeScript／Next.js Webアプリケーション
- 初期公開期間：少なくとも1か月

Feature Freezeは2026年9月24日、Release Readiness Gateは9月27日とする。Feature Freeze後は新機能を追加せず、不具合修正、Security確認、復旧試験、デモ確認へ充てる。予備期限は、主期限までに解消できなかった公開阻害障害への対応と運用安定化に使う。

B-05 Revision 1により、通常Projectでは自動Commit、自動Push、Draft PR作成をすべて初期状態で無効（OFF）とし、必要に応じてProject設定で個別に有効化できる。Demo Projectでは三つとも有効（ON）にする。OFFのままでもTask Assigneeは同じFinalizerをWebから手動実行できる。

B-06 Revision 1により、Runnerの正式な配布入口は`awop.app`と同一OriginのRunner設定・CLI利用手順ページとする。初期配布物は、Apple Silicon上のmacOS 26.xだけを対応環境とする、Developer ID Application署名・Apple notarization成功確認済みRunner Host bundleと固定VersionのNode.js 24 runtimeを含むVersion付きZIPとする。ページには現行Version、対応環境、SHA-256 checksum、署名・notarization確認方法、Download Link、User scopeのinstall・手動更新・uninstall手順を掲載する。Node.jsの事前導入、管理者権限、System-wide install、自動Updateは要求しない。Intel Mac、macOS 25以前、Windows、Linuxは対応済みと表示しない。

B-07 Revision 2により、初期VPSはKAGOYA CLOUD VPSのUbuntu Server 24.04 LTS、2 vCPU、2 GB memory、NVMe SSD 200 GBとし、日額28円・月額上限770円の日額・月額契約を使う。Application、PostgreSQL、Artifact VolumeのData配置国は日本とする。2 GB構成がLoad・Soak・再起動・Backup容量試験で不合格の場合は、B-04のQuotaを変更せず、同じKAGOYA CLOUD VPSの4 vCPU、4 GB memory、NVMe SSD 600 GB、日額63円・月額上限1,760円へ変更して再検証し、4 GBでも不合格または安全な変更不可ならB-07を`OPEN`へ戻して再決定する。Production Domain `awop.app`はPorkbun LLCで1年登録し、購入直前に登録可能、非Premium、初年度8.75 USD以下、更新・移管14.93 USD以下を再確認する。VPS外Backup先はAmazon S3 Standardの東京リージョン（`ap-northeast-1`）を使い、Block Public Accessを有効にして非公開とし、SSE-S3、TLS、最小権限IAMを使用する。VPS外送信前には既存のApplication側AES-256-GCM Backup暗号化を必須で使用する。

B-07の承認値はRelease Readinessの構成・料金・Data配置・Domain登録可否・非Premium・Backup送信境界の判定へ使う。承認値と不一致なら契約または購入を行わず、該当Decisionを`OPEN`へ戻して再決定する。B-07の承認だけでは契約、購入、Account・Resource作成、Credential発行、Data Upload、外部設定変更を実行せず、各操作は対象、送信Data、費用、副作用の明示承認を別途必要とする。

### 19.2 公開ベータの基準機能

- IdentityとProject：GitHub Login、Project、招待、標準Role、Project Scope
- Requestと共同作業：Request Chat、Task Contract、Requester承認、承認前の非公開、承認後のProject公開、Project Dashboard
- Runnerと実行：Pairing、LaunchAgent、AVAILABLE切り替え、Repositoryと基準Branchの登録、Runner Credential、実行制限、Codex CLI Adapter、Worktree、Test、安全な停止・再開、重複指示防止
- Workflow：Supervisor、任意のExplore、Implementation、Verifier、Evaluator、Finalizer、Queue、手動受領、Claim、Lease、Change Reservation、FIFO、Task Group、Task Assignee、BLOCKED、Human Gate
- 競合と記録：ファイル競合、意味上の競合、Conflict Review、Repository Map／Code Graph、Impact Map、Artifact、Audit、検証記録、Integration Confirmation、Map Change Approval
- 公開運用：Finalizerの自動Commit／Push／Draft PR設定、B-06承認済みRunner配布物、VPS、Domain、TLS、バックアップ、Demo Repositoryを使ったEnd-to-End Demo

公開運用で使うVPS、Domain、VPS外BackupはB-07 Revision 2の条件に従う。VPS外BackupはAmazon S3 Standard東京（`ap-northeast-1`）を使い、Block Public Access、SSE-S3、TLS、最小権限IAM、Application側AES-256-GCM送信前暗号化を満たす。

### 19.3 進捗が良い場合の実装順

1. Claude Code Adapter
2. 自動割り当て
3. 複数Implementation Worker
4. 詳細なCustom Role Editor
5. GitHub CI結果の取得とDashboard表示
6. Artifactの高度な保持設定
7. macOS Installerと自動Update（B-06で初期Release外とした追加機能）
8. WindowsおよびLinux Runner
9. Object Storage（B-07承認済みの初期Backup先以外）
10. Project AdminによるHuman Gateの担当者変更

### 19.4 公開ベータまでの工程

A-07は、主担当者一人がAI Agentを併用し、2026年8月20日に実装を開始する前提とする。

| 期間 | 実装対象 | 期間内の完了条件 |
| --- | --- | --- |
| 8月20日から8月23日 | Codebase、Database、状態遷移、Queue、Claim、Test基盤 | Task状態、二重受領防止、待機と再開の基本Testが通る |
| 8月24日から8月30日 | GitHub Login、Project Scope、Project、Role、Request Chat、Task Contract、Approval、B-07承認値に基づくVPS上のStaging、TLS、DBとArtifactの外部Backup | 他Projectの既知IDを使う要求を拒否し、Requestの非公開作成から承認後のProject公開までStagingで操作できる。Backupを一度取得できる。実際の契約・Resource作成・Backup Data送信は個別承認後に行う |
| 8月31日から9月6日 | macOS Local Runner、Pairing、Keychain、LaunchAgent、Heartbeat、Repository Binding、実行制限、Generic Analyzer | B-06承認済みの対応環境と配布物からRunnerを登録し、信頼済みRepositoryのFile MapとArtifactをControl Serverへ送信できる |
| 9月7日から9月13日 | Supervisor、Clarifying、Explore、Implementation、Worktree、Checkpoint、Codex CLI、Verifier、Evaluator、Finalizer | Webで承認したRequestからCodex CLIを実行し、検証した変更をCommit、Push、Draft PR作成まで一回通せる |
| 9月14日から9月20日 | Repository Map、Impact Map、Task Impact、Conflict Engine、FIFO、Task Group、Human Gate、一時停止と再開 | 競合Taskを理由付きで制御し、Human Gate解決後にCheckpointから再開できる |
| 9月21日から9月24日 | Remote統合確認、Baseline Map増分更新、DONE判定、Cancel、Dashboard、Artifact、Audit、Security確認、Backup復元、Rollback | 基準機能を実装し、復元とRollbackを一度確認したうえでFeature Freezeできる |
| 9月25日から9月27日 | Release Candidate、Domainと本番設定、復旧・Rollbackの再試験、複数ユーザー試験 | 20章の受け入れシナリオを実行し、Release Readiness Gateを通過する |
| 9月28日から9月30日 | 公開ベータ開始、ブース用リハーサル、Demo初期化手順、障害時の代替説明 | 初回利用手順とDemo復旧手順を別の端末から実行し、展示可能な状態にする |
| 10月1日から10月7日 | 予備期間。公開阻害障害の修正、運用安定化、再Deploy、再試験 | Release Readinessの条件を再び満たし、公開ベータとDemoシナリオを安定して実行できる |

期間内の完了条件を満たせない場合、未完了の基準機能を次期間の最優先にする。

依存しない次期間の作業は並行できるが、19.3の追加機能には着手しない。

基準機能の完了条件を満たし、未解決の重大障害がなく、End-to-End Demoが成功している場合だけ19.3の機能へ着手する。

追加機能は基準機能から無効化できる構成にし、Feature Freeze時点で未完成なら公開ベータから外す。

9月30日までに公開できた場合、予備期間は監視と不具合修正を優先する。公開ベータが安定し、追加機能を個別に無効化できる場合に限り、19.3の実装を進められる。

### 19.5 Feature FreezeとRelease Readiness

Feature Freezeでは次の条件を確認する。

- 19.2の基準機能を実装している
- Data Model変更、新しい外部連携、追加Adapterを停止している
- 未完了の追加機能を無効化できる
- Release Candidate用のMigrationとRollback手順を固定し、障害時に停止継続／Application Rollback／Forward修正／Backup Restoreのどれへ進むかを、DB／Migration状態、Schema互換性、Data保持可否、Restore Candidateの検証結果から一意に判断できる

Release Readiness Gateでは次の条件を確認する。

- 20章の受け入れシナリオの結果とEvidenceを保存している
- Demoシナリオが同じ環境で三回連続して成功する
- Project間分離、権限、二重受領防止、停止前Executionの拒否、Secret送信防止のTestが通る
- 新しいmacOSユーザーがRunner登録から最初のTask実行まで完了できる
- Runner設定・CLI利用手順ページを入口として、対応環境、Version付きZIP、checksum、署名・notarization確認、User scopeのinstall・手動更新・uninstallを一意にたどれる
- B-07のKAGOYA構成、日額・月額上限、国内Data配置、`awop.app`のPorkbun登録可能性・非Premium・価格、およびVPS外Backup保存先の国内配置・保存時暗号化・TLS・非公開・最小権限・復元可能性・最新料金を契約またはResource作成直前に再確認している
- B-07承認値との不一致時に契約・購入・Resource作成・Data Uploadを行わず、B-01またはB-07を`OPEN`へ戻せる
- 未署名、notarization未成功、checksum不一致、未対応OS／CPU、migration失敗のRunnerを公開または有効化していない
- VPS再起動後とBackup復元後に状態を照合し、安全に再開できる
- DBとArtifactのBackupから復旧できる
- データ消失、権限越境、二重実行、未検証内容の統合、Demo停止につながる既知障害が残っていない
- 本番Deploy、Rollback、Demo初期化、障害時説明の手順を用意し、Rollback / Recovery入口RunbookからBackup Restore Runbookへ一意に遷移できる

Feature Freeze後は、Release Readinessの条件を満たすための修正と展示準備だけを行う。予備期間に修正した場合も、関連する回帰TestとEnd-to-End Demoを再実行し、Rollbackできることを確認する。

Data Model変更、新しい外部連携、追加Adapterは、重大障害の修正に必要な場合を除いて行わない。

### 19.6 Scope変更の扱い

公開ベータのP0は19.2の基準機能とする。

日程だけを理由に、Project間分離、Task Group、意味上の競合、Human Gate、Mapなどの基準機能をDemo専用機能へ置き換えない。

基準機能を削る場合は、公開形態、受け入れ条件、Demoシナリオへの影響を示し、要件変更として明示的に決定する。

主担当者一人で19.2を実装する日程は高い進行Riskを持つ。各期間の完了条件を週末に判定し、未完了のP0、原因、次期間への影響を記録する。

Release Readiness GateでSecurityまたは整合性の条件を満たせない場合、受け入れ条件を黙って緩めない。予備期限への延期または明示的なScope変更を決定する。
