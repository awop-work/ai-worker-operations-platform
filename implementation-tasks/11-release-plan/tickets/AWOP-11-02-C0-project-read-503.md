# AWOP-11-02-C0: Demo Projectの認証済み読取503を解消

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（AWOP-11-02内訳）
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.1、19.4
- 対応AC：AWOP-11-02のProject／Member／Map初期状態の再生成
- 依存：AWOP-08、AWOP-09（受入済み）、AWOP-11-02の固定Demo Remoteと実Project作成（確認済み）

## 目的

Stagingのログイン済みProject読取を妨げるHTTP 503を再現し、原因が製品コードならControl Planeの最小修正を行う。

## Write Scope

- `src/auth/server-bootstrap.ts`
- `src/control-server/authorization/project-authorization.ts`
- `src/control-server/persistence/project-context.ts`
- `src/app/api/projects/dashboard-read/route-input.ts`
- `src/app/api/projects/[projectId]/dashboard/route-implementation.ts`
- `src/app/api/projects/[projectId]/members/route-implementation.ts`
- `src/app/api/projects/[projectId]/settings/route-implementation.ts`
- `tests/integration/awop-11-02-c0-project-read-503.test.ts`

原因がこの範囲外の場合は、変更前に必要なPathと根拠をReportへ返す。既存Testの修正が必要な場合も同様。

## 対象

- [x] 認証済みProjectのDashboard／Members／Settingsが503になる共通原因を、Composition RootとRoute間のModule境界を含めて局所再現で特定する
- [x] 製品コードの欠陥なら最小修正を行う
- [x] 同じProjectの読取成功と、未認証・別Project拒否を検証する

## 対象外

- Stagingへの接続、設定変更、Deploy
- Demo専用の認可迂回、直接DB編集、権限緩和
- Runnerの一般Task受領と三回Demo実行

## 受け入れ条件

- [x] 503の発生条件と原因が局所Evidenceで説明できる
- [x] 製品コード起因の場合、Dashboard／Members／Settingsの認証済み読取が成功し、未認証・別Projectは拒否される
- 製品コード以外が原因なら、変更を加えず不足する環境条件と安全な確認方法が具体化される（今回は該当しない）

## 検証

- [x] 原因を再現する最小のIntegration Testまたは既存Testの確認
- [x] 変更箇所に対応する型検査・対象Test
- [x] 認可の否定系

## Coordinator開始確認（2026-09-30）

ログイン済みChromeで新Project `69916418-8c72-4f3e-bfa3-da648527186c`を作成できたが、既存Projectと新Projectの`dashboard`、`members`、`settings`はHTTP 503。Project一覧・作成は成功し、Web／Control Plane Serviceは`active`。現在のStaging Control Plane Releaseは`control-plane-82540794047b-00767bb1cb816372`。レスポンス本文、Cookie、Raw Log、DB本文は調べていない。まずこの差を製品の認証・認可・読取経路で局所再現する。症状だけで原因を決めつけない。

AWOP-08・09の必要契約は受入済み。実装先Control Planeの作業ツリーはclean、WorkerはIDLE、上記Write Scopeに競合はない。外部Staging操作をWorkerへ割り当てない。局所修正後の実Staging確認はCoordinatorがAWOP-11-02親の受入で行う。

## Coordinator割当保留（2026-09-30）

Control Planeの通常Worktreeはcleanだが、Worker Hostが使う既存Session Worktreeは`coordination/awop-12-05`に固定され、多数の未コミット変更が残る。仕様Repositoryを`coordination/awop-11-02-c0`へ移した後の`_dispatch`はBranch不一致で割当前に拒否された。未コミット変更の所有者が未確認のため、Session Worktreeの切替・削除・上書きは行わない。Ticketは未割当の`READY`を維持し、実装・局所Validationは未開始。

利用者の指示により、IDLEを確認したうえで旧Session Worktreeを未コミット差分ごとAWOP作業領域の`awop-control-plane-stale-20260930`へ移動し、削除せず保持した。固定Runtime Pathには最新`main`を基にした`coordination/awop-11-02-c0` Worktreeが作成され、`_dispatch ... none control-plane`は成功した。Ticketは`IN_PROGRESS`、worker-1のattempt 1が実行中。Agent Sessionのstop／startは行っていない。

割当後のBase確認で、Staging配置Source `82540794047b`はControl Planeの`origin/develop` Headであり、Worker Worktreeの`main` Head `0a538c594407`には含まれないと判明した。配置Sourceとの比較なしにローカル`main`だけのTest結果を503の解消Evidenceへ採用しない。attempt 1のReport回収後、必要なら`origin/develop`に揃えた実行先で再検証する。

## Coordinator回収と再試行準備（2026-09-30、attempt 1）

WorkerのReportと差分なしを確認し`_collect`した。Outcomeは`blocked`だが、局所依存と専用Test DBを準備できるため、正式Ticketを`BLOCKED`にはしない。WorkerはSourceから503を返す複数の条件を列挙したが、実際の原因を再現できず、推測修正を行わなかった。Testも未実行。

旧`main`基点Branchを別名で保持し、固定Worker Worktreeの同名Branchを配置Source `origin/develop`（`82540794047b`）から作り直した。`npm ci --offline`はGitHub tarballのCache不足で完了しなかったため、同一`package-lock.json`のControl Plane通常Worktreeから既存`node_modules`をローカル複製し、配置SourceのPrisma Client生成に成功した。ローカルPostgreSQL Container内に`awop_test`が存在することをDB名だけで確認した。次の割当では`local-test-db` Profileで既存の認証済みRoute／Persistence Testを実行し、三つの503を共通原因で再現できるか確認する。Stagingへの接続、DB本文、秘密値、Raw Logは扱わない。

## Coordinator回収（2026-09-30、attempt 2）

`local-test-db` ProfileはWorker Hostに接続元`TEST_DATABASE_URL`がないため、Codex実行前に拒否された。Report、差分なしを確認して`_collect`した。これは実装の外部Blockerではなく実行環境の不足であり、Ticketは`IN_PROGRESS`を維持する。専用DBそのものは存在する。実Stagingの503について、限定したエラー分類の読取許可を別途確認中。

## Coordinator限定診断（2026-09-30）

追加許可を受けたStagingの直近3時間のService記録は11件、エラー分類に該当する記録は1件だったが、例外名・Prismaコードは記録されていなかった。ログ本文・認証値は出力していない。Routeが例外を503へ変換しているため、この記録だけでは原因を特定できない。

配置Sourceに対応するProtocol Commit `292ec01`をローカルでBuildし、Worker用の複製`node_modules`内だけへ反映した。Control Plane Testの型検査・Compileは成功。ローカルDockerの認証値をTest process内だけで使用し、隔離`awop_test` SchemaのProject access Test 1件とSettings Test 1件が非Skipで成功した。Members Test 3件はFixtureが`public.project_automation_settings`を参照して失敗したため、実Stagingの503原因のEvidenceには採用しない。DB本文・認証値は表示していない。実StagingのSchema／Migration読取許可を確認中。

配置Sourceの経路を追加確認した。Project一覧はSession・Restore Generation・MembershipとProjectだけを読み、Projectごとの認可を通らない。一方Dashboard／Members／SettingsはProjectAuthorizationを通る。Project作成はRole・PermissionのSeedとAutomation Settingsの更新まで成功しているため、これらのTableの完全欠落は現在の症状と整合しにくい。ただし、認可後の各読取も503へ変換されるため、発生箇所は未確定。StagingのMigration状態と必要なTable／Columnの読み取り確認を求めている。これは原因候補の絞り込みであり、DB不整合を断定するEvidenceではない。

利用者の調査指示を受け、許可範囲のStaging Schemaだけを読み取った。認可に必要な`application_sessions`、`restore_generations`、`memberships`、`project_role_permissions`等のTableと参照Columnはすべて存在し、失敗したMigrationは0件、最新適用は`00000000000053_awop_09_19_c33_d3_initial_analysis_repository_binding`だった。これで必要なTable／Columnの欠落は除外できるが、個々のRecord、配置済みPrisma Client、認可後の読取に関する原因は未確定。秘密値・DB本文は出力していない。

追加の明示許可を受け、合成Demo Projectの件数だけを照合した。Project、Activeな管理者Membership、有効な`PROJECT_VIEW`と`MEMBERSHIP_MANAGE`権限、Automation Settingsはいずれも1件だった。初期レコード欠落は今回の503を説明しない。配置済み読取コードの各段階を別プロセスで確認する診断を準備し、実Sessionメタデータの内部読取を含む範囲について追加許可を確認中。

追加許可の読取診断では、配置済みPrisma Clientの認可Query、Project／Automation Settings／Membershipの読取はすべて成功した。配置済みSourceを別Processで直接呼ぶと`ProjectAuthorization.authorize(PROJECT_VIEW)`は`ALLOWED`、Dashboardの読取とSerialize、Settings・Membersの読取も成功した。一方、同一ProcessでRoute Module群を追加Importした後の診断では、同じ認可結果からSettings読取が`PROJECT_SETTINGS_READ_REPOSITORY_INPUT_INVALID`となった。`project-context.ts`はModule局所の`WeakSet`をContextの信頼判定に使っており、Module複製時に発行元と検査元のToken集合が分かれる可能性がある。これはJiti診断でも発生しうるため、Next.jsの実Bundleで同じ分離が起きているかをWorkerが検証する。原因が未確定の段階で本番認可を緩めない。DB・Service・設定は変更していない。

## Coordinator受入（2026-09-30、attempt 3）

Reportを確認して`_collect`した。Next.jsの別Route Bundleで`project-context.ts`が別Module Instanceになり、認可側で発行したContextを読取側のModule局所`WeakSet`が拒否することを、`tests/integration/awop-11-02-c0-project-read-503.test.ts`で再現した。`src/control-server/persistence/project-context.ts`の発行済みToken集合だけを同一Node Processで共有する修正を確認した。Diffはこの製品ファイルとIntegration Testの2件のみでWrite Scope内。Coordinatorは認可迂回がないことを確認し、既存`tests/unit/project-context.test.ts`の未発行Object拒否も照合した。

Workerの対象Integration Test、`npm run typecheck:web:run`、Control Plane TestのTypeScript型検査、対象ESLint、Next.js本番Build、`git diff --check`はいずれも成功。別Module InstanceでのDashboard／Members／Settingsの認証済み読取は200、未認証と別Projectは拒否された。この子Ticketの局所修正を受け入れる。StagingへのDeployと実画面での再確認は対象外であり、親AWOP-11-02の受入で行う。
