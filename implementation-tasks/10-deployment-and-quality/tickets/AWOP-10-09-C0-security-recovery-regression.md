# AWOP-10-09-C0: Security・Recovery横断回帰

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18
- 対応AC：AC-17、20.1、Release Readiness
- 親チケット：AWOP-10-09
- 依存：AWOP-10-03〜AWOP-10-08

## 第1フェーズの終了と引き継ぎ（2026-12-14）

実環境での復旧演習を[AWOP-17-25-C5](../../17-phase-2/tickets/AWOP-17-25-C5.md)・[C6](../../17-phase-2/tickets/AWOP-17-25-C6.md)へ引き継ぎ、第1フェーズの作業を終了した。

10月の非DB 57件・隔離DB 15件は旧版の確認結果。Control Plane `3383236` の `.github/workflows/ci.yml` には専用DBの復元試験があり、`tests/restore_database.rs` は競合時のロールバックと旧世代の失効を検査する。今回はバックアップの内容検証・重複・不整合を扱う単体試験3件が成功。[Rust移行の受け入れ](../../../research/migrations/rust/compatibility-matrix.md#rust移行の受入結果2026-12-09)では実S3からの復元を除外している。

第2フェーズではバックアップ取得、隔離復元、切り戻し、VPS再起動を同じ演習で追い、旧Executionと旧資格情報の拒否を確認する。DB内のロールバック試験と運用上の切り戻しを区別する。[復旧手順](../../../operations/backup/control-plane-recovery.md)に従い、[RPO最大12時間](../../../requirements/10-deployment-and-quality.md)と、安全化の開始から再認証・照合を終えて新規実行を許可できるまでのRTOを記録する。RTOの合否は目標値の承認後に判断する。

## 目的

Project分離、Credential失効、未検証統合、Secret非記録とBackup→Restore→Rollback→VPS再起動を横断回帰する。

## 対象

- [ ] Security境界を回帰する
- [ ] Backup、Restore、Rollback、再起動を連続実行する
- [ ] 復旧後の旧Execution／Credential拒否を確認する

## 受け入れ条件

- [ ] 承認済みRPO／RTO内で復旧できる
- [ ] 復旧後に旧Execution／Credentialを受理しない
- [x] 個別TicketのTestを再利用する

## 検証

- [ ] Security回帰／Recovery演習

## 2026-09-29 Coordinator確認

運用担当の決定により、2026-10-09のハッカソンDemoを最優先し、実Backup取得・復元演習は初回リリースの受け入れ条件から外す。これらの演習は10月9日の終了後に実施する。本Ticketは未実施の作業を残すためTODOを維持するが、実Backup・復元演習の未完了を初回Demoの開始を止める条件にしない。B-04 Revision 2と要件10・12・11の本番運用向け復元条件は、Demo向けの延期と区別して保持する。

先行する局所確認では、Control Plane PR #112のHeadで既存Testを再利用し、認証Session／CSRFの6件と復元世代・旧状態失効のUnit Test 13件が成功した。これは実Backup取得・復元演習の代替Evidenceではない。次の作業は10月9日のDemoに必須な経路を優先する。

## Coordinator先行割当（2026-10-03）

依存するAWOP-10-03〜08は正式TicketでDONE。実Backup／復元の延期を保持したまま、更新済みSourceに対するControl Planeの局所Security・旧世代拒否試験を先行する。本番RPO／RTO、実Backup→Restore→Rollback→VPS再起動、Runner側境界をこの局所確認で代替しない。

- Group：`awop-release-readiness-20261003`
- 実行先Repository：`control-plane`、Environment Profile：`local-test-db`
- Group Branch：`coordination/awop-10-32-runtime-audit-20261002`、Base：`a3de1ca8d973bf37ca54a3c6a5c32651644e0b9d`（採用develop）、統合先：`develop`、担当：割当Worker
- 実行するSource HEADがこのBaseと一致することを最初に確認する。異なる場合は試験Evidenceを同一Candidateへ結び付けず、Coordinatorへ返す。
- AWOP-11-01／11-03の文書Scopeと非重複。製品Source・正式Ticket・Summaryは変更しない。

### 局所検証

所有Repositoryのpackage.jsonと既存Testを確認し、Session期限／失効・Cookie／CSRF／別Origin、Browser／RunnerのProject越境・退出・Credential失効、Secret非記録、旧世代のResult／Event／Artifact／Git報告拒否を対象とする。候補は既存の`application-session`、`auth-browser-boundary`、`auth-security`、`project-scope-browser`／`project-scope-runner`、`awop-09-01-auth-scope`、`structured-logging`、`awop-10-04-c0-restore-generation-invalidation`、`awop-10-04-c1-restore-waiting-relogin`のUnit／Integration Test。

実DBの局所候補は`application-session`、`awop-01-04-project-scope`、`awop-01-04-generation-fence`、`awop-09-21-c1-fixed-role-auth`、`awop-07-12-r6-runner-authentication`、`awop-10-04-c0-restore-generation-invalidation`、`awop-10-04-c1-restore-waiting-relogin`の既存Integration Test。Hostが注入するloopbackの`awop_test`だけを使い、世代切替試験は当該attempt専用の隔離Schemaで既存Migrationを適用して排他・直列実行する。共有Schemaや開発・本番DBのReset／Drop、実Backup取得・復元は行わない。隔離できなければDB未実行と具体的な不足条件を返し、利用可能な非DB試験を続ける。

現在のCompile入力に含まれない既存Testがあるため、古いdistをEvidenceに使わない。既存jitiのSource実行か、対象だけのfresh compileで現在のSourceを確認する。新しいTest／Fixture／Scriptを作らず、既存の能力を再利用する。失敗時は再現条件・所有境界を記録し、今回は製品修正を行わない。

結果はRepository相対の`docs/validation/security-recovery-local.md`へSource HEAD、実行Command、pass／fail／skip／未実行、DB隔離方法、確認した境界と未確認の全体条件を記す。秘密値、接続URL、Raw Log、ローカル絶対Pathは記載しない。外部接続、依存取得、Commit／Push／Merge／Deploy、サービス設定変更は行わない。全体の未確認工程が残るため、局所試験が成功しても本Ticket全体は`partial`で返す。

## Write Scope

- `docs/validation/security-recovery-local.md`
- `tests/integration/awop-10-04-c1-restore-waiting-relogin.test.ts`

## Coordinator回収・retry（2026-10-03）

attempt 1はHostの`local-test-db`環境Profile判定で停止し、Codexは開始されなかった。Reportとcleanな実行先、Source HEADが指定Baseと一致することを確認して回収した。安全な専用Test DB接続がHostへ供給されていないか条件を満たさないため、実行済み試験は0。本Ticketは実行環境の部分的不足だけでBLOCKEDへ変更せず、IN_PROGRESSを維持する。

次attemptはEnvironment Profileを`none`にし、上記の非DB試験と検証記録だけを進める。DATABASE_URL／TEST_DATABASE_URLを独自取得・推測・注入せず、DB Integration、Migration、Schema作成・削除は実行しない。既存依存の読み取り再利用は可能だが、Installや共有Prisma Clientの再生成はしない。DB試験は安全なHost入力と隔離Schemaを用意した後の別attemptへ残す。試験が起動できない場合も、実行した試行と不足する入力を具体化し、成功へ変更しない。

## attempt 2回収・実行環境の再利用（2026-10-03）

attempt 2はSource HEAD照合と記録作成が完了したが、新規Worktreeにjitiがなく、既定Node 22.12.0でTestは0件実行。Source試験で`JITI_TSCONFIG_PATHS=false`を指定した試行も記録されている。このattemptをSecurity成功として受け入れない。

次attemptも`none`で非DB試験だけを進める。既にローカルにあるnodenvのNode 24.18.0をsubprocessのPATH先頭へ指定し、実行Versionを確認する。通常Control Plane Checkoutの既存`node_modules`は読み取りで利用できる。Worktreeの`node_modules`が存在しない場合に限り、同依存Directoryへのsymlinkを生成してよい。既存Directory／linkは上書きせず、通常Checkoutの依存、Prisma Client、lockfile、Node設定を変更・Installしない。これは局所実行環境の再利用であり製品Source差分に含めない。

jitiでTypeScript Sourceを実行する際は通常のtsconfig paths解決を使用し、Compile済みdist用の`JITI_TSCONFIG_PATHS=false`を流用しない。現在のSourceで実行できる既存の非DB試験を先に進め、対象Fileが存在しない場合は実在する同境界の既存Testを選ぶ。環境確認だけで停止せず、実行したpass／fail／skipと実行不能を正確に返す。DB、実復旧、外部通信は引き続き行わない。

## Coordinator回収（2026-10-03、attempt 3）

Worker-3のpartial Report、Source HEAD、実差分を確認して回収した。変更は`docs/validation/security-recovery-local.md`だけ。既存の非DB Unit Test 9 FileをNode 24.18.0、jitiのtsconfig paths有効で実行し、57 pass／0 fail／0 skip。Session失効・Cookie／CSRF、Project越境・Membership再読込、旧Runner Credential拒否、Secret／Path非記録、旧世代Result／Event／Artifact／Git報告拒否、WAITING／再認証を局所確認した。

新しいTest・製品変更・依存取得・DB操作はない。DB Integration、実Backup→Restore→Rollback→VPS再起動、本番RPO／RTOとRunner E2Eは未確認。これらの未確認をUnit成功で代替せず、全体はIN_PROGRESSを維持する。

## Coordinator局所DB検証（2026-10-03）

既存Control PlaneのローカルDB設定の変数参照をprivate process内だけで解決し、既存Hostの`local-test-db`安全判定でloopbackの`awop_test`かつ開発DBとは別と確認した。Agent Session／Host入力は変更せず、Coordinatorの最終局所検証として専用の固有Schemaを作成した。採用Sourceの全69 Migrationを既存Prisma 6.17.1 CLIで適用し、完了69件・失敗0件・各SQL checksum一致と初期current世代0を確認した。既存Clientを読み取り再利用し、再生成・依存取得・開発DB操作・実Backup／復元はない。

Node 24.18.0、Source jiti、tsconfig paths有効、File直列で上記7 Integration Fileを実行した結果、14 pass／1 fail／0 skip。同条件を新しい固有Schemaで再確認し、同じ結果を再現した。失敗は`awop-10-04-c1-restore-waiting-relogin.test.ts`の「persists restore waiting, invalidated execution, and state history in the Prisma transaction」で、FixtureのProject削除が`project_automation_settings_project_id_fkey`により拒否された（PostgreSQL 23503）。finallyのCleanupが失敗しているため、当該Test本文の成功を推定しない。各Schemaは検証後に所有Schemaだけを削除し、既存DataはResetしなかった。最初の起動不能試行はjiti参照先不足であり、製品試験成功に数えない。

attempt 4は文書ScopeだけでDispatchされた。既存57件の成功を再実行せず、上記診断と未確認を検証文書へ整理する。Test Sourceの修正はこのattemptへ追加せず、回収後に明示Scopeを更新した次attemptへ渡す。全体の実復旧Gateを残してpartialで返す。

## attempt 4回収とFixture限定修正（2026-10-03）

文書だけのpartial ReportとScopeを確認して回収済み。DB結果・Cleanup失敗・未確認の実復旧Gateが正式記録と一致し、成功済み57件を繰り返していないことを確認した。

次attemptは`none`で既存C1 Integration FixtureのCleanupだけを修正する。採用Source HEADと現在の差分を確認し、当該Fixtureが作成・誘発したProject依存Dataを調べ、Fixture自身のProject IDに限定して安全に片付ける。製品Source、Migration、認可・拒否のAssertion、DB安全判定は変更せず、Testをskipへ変更しない。新しいTest／Fixture／Scriptや広いResetは追加しない。

通常Control Planeの既存依存とNode 24.18.0を読み取り再利用でき、Worktreeの`node_modules`がない場合だけ一時symlinkを作れる。Sourceの当該Fileに対応する型検査・Lint・利用可能な非DB実行と`git diff --check`を行う。WorkerはDB入力を独自取得・注入せず、DB試験はCoordinatorが修正後に再実行する。成功済み非DB57件や無関係な全面Testは繰り返さない。検証文書へ原因・修正範囲・未実行DB再確認を追記し、全体の実復旧Gateを残してpartialで返す。

## Coordinator最終局所確認（2026-10-03、attempt 5）

partial Reportと5行のTest差分を確認して回収した。Fixture固有Project IDをParameterとしてAutomation設定を削除し、その後でProjectを削除する変更だけで、Assertion・DB安全判定・製品Source・Migrationは変更されていない。WorkerのESLintと非DBケース1 pass／DBケース1 skipを確認した。既存の`tsconfig.control-plane-tests.json`は当該Fileを含まないため、そのCommandの成功だけを当該Fileの型検査Evidenceにしない。Coordinatorが既存設定を継承した一時設定で当該Fileのincludeを明示し、既存依存の読み取り再利用でno-emit型検査を補完して成功した。

修正後の採用Source＋Test Fixture差分で、既存7 Integration Fileを新しい隔離Schemaへ直列実行し、**15 pass／0 fail／0 skip**。全69 Migrationの適用・checksum一致、試験後のcurrent世代0への復帰、所有Schemaと一時依存symlinkの削除も成功。14 pass／1 failだったCleanup欠陥は、修正後に当該DBケースを含む15件の成功で解消を確認した。

Application SourceのBaseは`a3de1ca8d973bf37ca54a3c6a5c32651644e0b9d`のままで、Test Fixtureは未Commit差分を含む。修正後File SHA-256は`ce182d1fea1548f7075829a875bdae589e15da1f2d649777661ad37275bd8e0d`。Worker差分の引継ぎは[attempt 5 Summary](../../summaries/tickets/10-deployment-and-quality/AWOP-10-09-C0/20261002T224546Z-worker-1-attempt-05.md)を参照し、DB最終結果は本節を正本とする。秘密値・Raw Log・接続URLを保存していない。

非DB57件と今回Integration15件は局所Evidenceとして確認済み。実Backup→Restore→Rollback→VPS再起動、本番RPO／RTOとRunner横断E2Eは未確認で、実Backup／復元は10月9日後の延期を維持する。全体はIN_PROGRESSであり、局所成功だけで親の受入・Release Readinessへ変更しない。
