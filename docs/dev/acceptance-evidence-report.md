# Release Candidate Acceptance Evidence Report

## 判定

| 項目 | 現在の記録 |
| --- | --- |
| 集約基準日 | 2026-10-03 |
| 現行Candidate | `RC-2026-10-03-A`（暫定。確定前） |
| Build | Protocolは2回44 File一致、Runnerは2回135 File一致。Webは2回Build成功、Next生成物に差あり。Control Planeのcompiled入口も各2回成功。正式配布物・実環境は未照合 |
| Acceptance Gate | **NOT ACCEPTED** |
| Registryのcanonical Entry | 25件（AC-01〜AC-23、20.1。AC-01は2件） |
| 現Candidateの実行結果 | 25件すべて `NOT_RUN` |
| 現CandidateのEvidence Path | 25件すべて未登録 |

このReportは、[Test Case Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry)、受入Ticketの記録、[Candidate選定記録](./release-candidate.md)を照合した索引である。Registry上のResultとEvidence Stateを正本として扱う。過去の個別試験成功は元のSnapshot・日時・範囲のまま示し、今回のCandidateへ転記しない。

受入に必要なEntryに未実行またはEvidence欠落があるため、Gateは合格にならない。Registryの25 Entryに記録済みの `FAIL` または `ERROR` はない。未実施を失敗結果へ読み替えず、`NOT_RUN` としている。補助局所DB試験の失敗は下記に分けて記録する。

## Candidateと実行Snapshot

`RC-2026-10-03-A` はローカルで選定中の暫定候補であり、Release Candidateとして確定していない。Application lockfileが参照するProtocol Commitと選定Protocol Source Commitは異なるが、両CommitのGit treeは同一と確認済みであり、このCommit ID差だけをSource不整合とは扱わず、pin変更も求めない。Protocol／Runnerの局所Buildは各2回一致し、3 Consumerの現在のProtocol生成物も新しいBuildと全44 Fileが同一だった。Webも標準Build2回成功したが、193→196 File、共通34 Fileのbytes差、追加5・削除2があり、完全一致は未確認。Coordinatorは2回目196 Fileの実体・hashを照合済み。局所69 Migration適用も成功。Control Planeも標準wrapperを使わずcompiled入口2種が各2回成功した。Workerの2回比較と終了後実体のManifestを分けて記録する。正式配布Artifact、Production設定、対象環境のMigration適用状態、Runner配布Artifactの実体と署名等は未確認である。詳細は[Candidate記録](./release-candidate.md)を参照。

Registry Entryに対応する現Candidateの受入実行は未実施である。すべてのRegistry Entryについて、実行時Candidate、実行日時、Build Identity、元Test結果へのEvidence Path、EntryのCleanup結果は未登録である。下記の補助局所試験とそのCleanup結果は別に記録する。Registryには計画上のCleanup条件が記載されているが、これを実行済みCleanupとみなさない。

## Registry Entry別結果

全行のResult／Evidence State／Decisionは現行Registryの記録に一致する。Evidence Linkはcanonical EntryのRegistry行を指し、実行Artifactへのリンクではない。`-` はRegistryにその値がなく、元Evidenceを追跡できないことを表す。

| Test Case ID | 対象 | Result | 実行日時 (UTC) | Candidate / Build | Evidence Link | Evidence State / Decision |
| --- | --- | --- | --- | --- | --- | --- |
| `TC-12-01-AC-01-01` | AC-01 公開範囲 | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-01-02` | AC-01 集約Report | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-02-01` | AC-02 RequestからDONE | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-03-01` | AC-03 二重受領防止 | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-04-01` | AC-04 Conflict Gate | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-05-01` | AC-05 Repository協調 | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-06-01` | AC-06 Assignment境界 | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-07-01` | AC-07 Dependency待機 | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-08-01` | AC-08 macOS Runner切断 | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-09-01` | AC-09 Baseline Map | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-10-01` | AC-10 Private境界 | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-11-01` | AC-11 Human Gate | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-12-01` | AC-12 Impact承認 | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-13-01` | AC-13 Finalizer | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-14-01` | AC-14 Remote統合とDONE | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-15-01` | AC-15 Conflict Engine | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-16-01` | AC-16 Explore手順 | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-17-01` | AC-17 Restore世代 | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-18-01` | AC-18 Cancel手順 | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-19-01` | AC-19 Runner選択 | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-20-01` | AC-20 Invitation | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-21-01` | AC-21 Egress / Secret scan | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-22-01` | AC-22 Gate差し戻し | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-AC-23-01` | AC-23 Repository所有・Admission | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |
| `TC-12-01-20-1-01` | 20.1 共通安全確認 | NOT_RUN | - | - / - | [Registry](../../implementation-tasks/13-decisions/TRACEABILITY.md#awop-12-01-test-case-registry) | PLANNED / NOT_ACCEPTED |

AC-23 was added after the Ticket's AC-01–AC-22 scope. It remains visible because it is already a canonical Registry Entry; this Report does not redefine the Ticket's acceptance scope. The 20.1 common safety Entry is likewise tracked under its existing Registry ID.

## 過去の個別受入記録

以下は元Ticketの範囲で実行・受入された結果で、対応する今回Candidateの試験結果ではない。これらの結果にはRelease Candidate IDやBuild Identityが紐づいていないため、現行Registryの `NOT_RUN` を置き換えない。各リンクは記録元であり、Registryに未登録のArtifactを新たに指すものではない。

| 対象 | 過去結果と実行日時 | Build / Candidate | 元記録・追跡先 | 範囲と限界 |
| --- | --- | --- | --- | --- |
| AWOP-12-03 Registry定義 | DONE。2026-08-29受入。Checker 13件成功、型検査成功 | Registry Checkerの実行Snapshot。Release Candidateではない | [正式受入記録](../../implementation-tasks/12-acceptance-scenarios/tickets/AWOP-12-03-test-registry.md#coordinator受入記録2026-08-29), [Summary](../../implementation-tasks/summaries/tickets/12-acceptance-scenarios/AWOP-12-03/20260828T184826Z-coordinator.md) | RegistryのSchema・ID・規則の検査であり、製品横断Acceptanceの実行成功ではない。 |
| AC-03、AC-07、AC-15、AC-17（AWOP-12-04） | DONE。2026-09-25受入。専用DB Test 1 pass、0 fail、0 skip | `control-plane` Test Snapshot。Release Candidate／Build ID未記録 | [正式受入記録](../../implementation-tasks/12-acceptance-scenarios/tickets/AWOP-12-04-concurrency-faults.md#受入確認2026-09-25), [Summary](../../implementation-tasks/summaries/tickets/12-acceptance-scenarios/AWOP-12-04/20260925T130333Z-worker-1-attempt-06.md) | Stale Execution Resultと拒否Audit等を対象とするTicket試験。全ACを今回Candidate上で実行した結果ではない。 |
| AC-07、AC-08、AC-17（AWOP-12-05 / C0） | DONE。2026-09-28受入。Runner試験22件成功、実macOS遮断・復旧1件成功、二Runner非移行DB Test 1 pass | `runner`／`control-plane` の別Test Snapshot。Release Candidate／Build ID未記録 | [正式受入記録](../../implementation-tasks/12-acceptance-scenarios/tickets/AWOP-12-05-runner-faults.md#coordinator最終受入2026-09-28), [C0正式記録](../../implementation-tasks/12-acceptance-scenarios/tickets/AWOP-12-05-C0-offline-runner-binding.md), [Runner Summary](../../implementation-tasks/summaries/tickets/12-acceptance-scenarios/AWOP-12-05/20260928T092716Z-worker-2-attempt-19.md), [C0 Summary](../../implementation-tasks/summaries/tickets/12-acceptance-scenarios/AWOP-12-05-C0/20260928T095706Z-worker-1-attempt-05.md) | AWOP-12-05の正式記録ではHeartbeat／WAITINGの一部を既存06系Evidenceで補完。Production timeout経路の直接E2Eは範囲外。 |
| AC-13、AC-14、AC-18（AWOP-12-06） | DONE。2026-09-25受入。Local Git統合Test 5件成功 | `control-plane` Test Snapshot。Release Candidate／Build ID未記録 | [正式受入記録](../../implementation-tasks/12-acceptance-scenarios/tickets/AWOP-12-06-git-reconciliation.md#受入確認2026-09-25), [Summary](../../implementation-tasks/summaries/tickets/12-acceptance-scenarios/AWOP-12-06/20260925T130020Z-worker-2-attempt-02.md) | Local bare RemoteでのReconcile、Operation ID再送抑止等を検証。Candidate上の手動Remote／Demo Acceptanceではない。 |

AWOP-12-07は正式Ticket上で `IN_PROGRESS`。Runnerの局所否定試験が先行着手されたが、AC-10、AC-20、AC-21、20.1に対応する横断Security／Recovery受入は未完了である。先行するRelease Candidate記録も受入シナリオ、Demo三回連続、Backup復元／Rollbackを未実施としている。

## 補助局所Security Evidence

次の二つは採用Source上での局所試験結果として関連する補助Evidenceである。どちらも現CandidateのRegistry結果や製品横断受入へ転記せず、AWOP-12-07を完了扱いにしない。

| 対象 | 局所結果・実行時点 | Sourceとの対応 | 元記録・範囲と限界 |
| --- | --- | --- | --- |
| AWOP-10-09-C0 Control Plane | 57 pass／0 fail／0 skip。2026-10-02 16:11 UTCにSummary更新 | Summaryは指定・採用Control Plane BaseとのHEAD一致を記録 | [Summary](../../implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-09-C0/20261002T161107Z-worker-3-attempt-03.md)、[正式Ticket記録](../../implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-09-C0-security-recovery-regression.md)。非DB Unit TestでSession／CSRF、Project境界、旧Credential・旧世代拒否等を確認。当時DB Integrationは未確認で、後続15件の結果を下記に記録した。実Backup／Restore／Rollback、本番RPO／RTO、Runner横断E2Eは未確認。 |
| AWOP-12-07 Runner | 37 pass／0 fail／0 skip。2026-10-02 16:19 UTCにSummary更新 | Summaryは指定Runner BaseとHEAD一致を記録し、CandidateのRunner Sourceと一致 | [Summary](../../implementation-tasks/summaries/tickets/12-acceptance-scenarios/AWOP-12-07/20261002T161951Z-worker-3-attempt-01.md)、[正式Ticket記録](../../implementation-tasks/12-acceptance-scenarios/tickets/AWOP-12-07-security-recovery.md)。fresh compile後、注入Resolver／Queue／Detector／TransportによるSecret／Egress拒否を確認。実通信・実環境Egress、Multi-tenant、Backup Restore後の旧状態拒否は未確認。 |

2026-10-03にCoordinatorが採用Control Plane Sourceの既存7 Integration Fileを専用`awop_test`の固有Schemaで直列実行し、14 pass／1 fail／0 skipを同条件で再現した。69 MigrationのFresh適用・checksum一致は成功。失敗は復元WAITING試験のFixture Cleanupで、Projectに関連するAutomation設定が残り、Project削除がForeign Key制約に拒否された。これは修正前の履歴であり、当時は修正後のDB再確認が未実施だった。[10-09-C0正式記録](../../implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-09-C0-security-recovery-regression.md#coordinator局所db検証2026-10-03)を正本とする。各試行の固有Schemaは削除済みで、実Backup／復元・RPO／RTO・製品横断E2Eは実施していない。

その後WorkerがFixture Cleanupだけを5行修正し、Coordinatorが変更Fileを含むno-emit型検査と実DB再実行を確認した。既存7 Fileは**15 pass／0 fail／0 skip**、69 Migration完了・checksum一致、試験後のcurrent世代0、所有Schema・一時依存symlinkの削除を確認済み。修正後Fixture SHA-256と未Commit差分の範囲は[10-09-C0最終局所確認](../../implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-09-C0-security-recovery-regression.md#coordinator最終局所確認2026-10-03attempt-5)に記録した。上記14／1は修正前の履歴であり、現在の局所結果は15／0である。実復旧とRegistry全体のNOT_RUN／NOT ACCEPTEDは変更しない。

非DB局所94件と、別途Integration15件が成功しているが、いずれも対象境界を限定した試験である。AWOP-12-07は`IN_PROGRESS`のままとし、実環境Egress、Multi-tenant横断、Backup復元後の旧認証・結果拒否および対応Registry条件のEvidenceを別途必要とする。これらの結果は、現Candidateの25 canonical Entryすべてが`NOT_RUN`である記録を変更しない。

## Gate欠落・次のAction

| 欠落・未確認項目 | 現状 | 次に必要なAction |
| --- | --- | --- |
| CandidateとBuildの固定 | Candidateは暫定。Protocol tree同一、Protocol／Runner局所Build各2回一致、Web2回成功と変動出力・2回目実体照合を記録。Control Plane compiled入口は各2回成功、終了後実体のManifestを集計済み。過去Manifestは履歴に限定し、定義済み形式の最終実体hashを確認。標準wrapper／正式配布物は未受入 | pin変更や成功済みBuildの再実行を前提とせず、Manifestの形式、生成物の由来と正式配布Artifact Identityを記録する。 |
| 25 canonical EntryのCandidate実行 | Registry全件 `NOT_RUN` / `PLANNED` | 承認済みの同一Candidateで各Entryを実行し、Result・UTC実行日時・Candidate／Build・既存Evidence Path・CleanupをRegistryへ記録する。 |
| Evidence参照と到達性 | Registryの全Evidence Pathが `-`。今回確認でArtifactへの実体リンクなし | 実行後に各Repository相対Evidence参照を解決できることを確認する。既存Artifactは複製せず参照する。 |
| AC-02の連続Demo | 3回とも `NOT_RUN`、連続成功数0 | CandidateとBuildを固定し、Demo手順どおりReset／Request-to-DONE／Cleanupを3回連続で実行し、各Runの既存Evidenceを紐付ける。 |
| AC-10／AC-20／AC-21／20.1のSecurity・Recovery | 12-07 `IN_PROGRESS`。Control Plane 57件／Runner 37件の局所Testは補助Evidence。Registryは未実行 | AWOP-12-07の範囲で未確認の横断Security、Egress、Restore世代と共通安全確認を実行し、Test結果・Cleanup・Evidenceを記録する。 |
| Cleanup | Registry EntryのCleanupは未登録。補助DB試験の所有Schema・一時依存symlinkのCleanupは成功 | 実施した各Fixture／Demo／一時環境のCleanupを確認し、結果を元Evidenceへ記録する。 |
| Candidateの運用・復元Gate | Production設定、Migration状態、Runner配布物、Backup復元／Rollback等が未確認 | [Candidate記録](./release-candidate.md)の残確認項目と要件19.5をEvidence付きで解決する。 |

いずれかの必須Entryが未実行、`FAIL`、`ERROR`、Evidence欠落、Cleanup未確認、またはCandidate／Build不一致である間、全体Gateを `NOT ACCEPTED` のまま保つ。Test結果の自動補正や過去結果からのPASS転記は行わない。

## 追加の局所否定試験（2026-10-03、AWOP-12-07）

固定Control Plane Sourceの未実行Integration 3 Fileを、新規隔離Schemaと専用Test DBで直列実行した。69 Migrationは全件完了・checksum一致、Restore generation 0。22件中19 pass／3 fail／0 skip。Artifact storage 19件は成功。Project Scope 2件はFixture cleanupの外部キー制約、production role composition 1件は衝突試験の期待503に対する400で失敗した。失敗を隠さず同Ticketで修正・再検証する。今回所有した外側Schemaと依存symlinkは後始末を確認した。

これは局所DBの実行結果であり、現Candidateの全面AC、Multi-tenant横断E2E、実Secret送信拒否、実Backup復元の結果を置き換えない。25 Registry EntryのNOT_RUN、主要10件の状態、延期済み実復元の条件を維持する。AWOP-11-01の追加機能除外条件とAWOP-11-05の現Sourceへの手順同期もpartialとして回収済みで、実環境OFFやDemo成功とは扱わない。

02-08／09-08の専用子Schema prefixの残存数は読取確認で0件。09-06合成Process試験は現Control Planeに存在しない旧local-runner Importで開始前に停止したため、5 Caseは未実行として扱う。試験入口の移管不整合を製品の認可欠陥と断定しない。

Fixture修正後は対象2 FileのnoEmit型検査成功。新規隔離Schemaで3 Caseを再検証し、02-08の1件は成功、02-07の2件はClaim予約のADMISSION_POLICY_INCOMPLETEで失敗した。cleanup外部キー失敗が先行原因を隠していたため、現Admission条件とFixtureの照合を同Ticketで継続する。成功済み09-08の19件と合わせ局所20件成功・2件失敗だが、異なる修正Snapshotの結果を全面AC成功へ読み替えない。

02-07のAdmission Fixture補足後、noEmit型検査は成功。2 Case再実行は0 pass／2 fail／0 skipで、Conflict Decision再検査のCLAIM_RESERVATION_INELIGIBLEが残った。現永続Conflict／snapshot契約とFixtureの照合へ限定retryした。旧失敗は履歴として残し、全体E2E成功へ補正しない。

02-07のpersisted Conflict Fixture修正後、noEmit型検査成功。2 Case再実行は0 pass／2 fail／0 skipで、Conflict Snapshotの必須Task Repository／Task Impactチェックで停止した。現Task・Map関連行を持つ合成Fixtureの補足へ限定retryした。実行失敗はIN_PROGRESSのまま記録する。

02-07のTask／Map関連Fixture補足後、noEmit型検査は成功。2 CaseはMap VersionのSQL INSERTが必須updated_atを欠くSQLSTATE 23502で停止した。Fixture作成transactionはrollbackされ、所有Schema／依存linkの後始末確認済み。同TicketでFixture必須Fieldの最小補足へ返した。

02-07のMap Version時刻補足後、noEmit型検査は成功。2 Caseは合成Conflict Decisionの空targetNodeIdsを現Factoryが拒否し、INCOMPLETE_REFERENCEで停止した。対象Task ImpactのMap Node参照とFactory全体の整合確認へ限定retryした。隔離Schema／所有依存linkの後始末確認済み。

## 追加局所DB確認の最終結果（2026-10-03）

AWOP-12-07 attempt 9のFixture修正後、02-07対象FileのNode 24.18.0／TypeScript 6.0.3 noEmitは成功・診断0。新規隔離Schemaで69 Migration完了・checksum一致・Restore generation 0を確認し、2 pass／0 fail／0 skip。越境・失効拒否と予約衝突時のQueue／Artifact／Audit rollbackを既存Assertionで確認した。終了後generation 0、所有Schema削除・依存link解除も確認した。

追加の局所DB確認は02-07の2件、02-08の1件、09-08の19件、計22件が成功。成功済みFileは繰り返していない。前回までの失敗を履歴として残し、現在の検証内容のhashと範囲は[正式Ticket最終記録](../../implementation-tasks/12-acceptance-scenarios/tickets/AWOP-12-07-security-recovery.md#coordinator局所db確認完了2026-10-03attempt-9)で追跡する。製品Source・Migrationの変更はない。

局所回帰の成功を今回Candidateの全面AC、実通信・Multi-tenant横断・招待受諾・実Backup復元の成功へ転記しない。旧Importで開始できなかった09-06は未実行、25 Registry EntryはNOT_RUN、TicketはIN_PROGRESS。実復元の延期条件を保持する。

## 現Runnerの局所再送拒否確認（2026-10-03）

AWOP-12-07 attempt 11を回収した。採用Runner Sourceで既存2 Fileをfresh compileし、Journalの並行重複、旧Execution／Session／Restore generation Result拒否、古いExecution／generation再接続拒否の指定3 Caseは3 pass／0 fail／0 functional skip。対象外Caseはpatternで除外した。Node 24.18.0／TypeScript 6.0.3、注入in-memory filesystemと合成Portによる局所確認で、製品Source／Testの変更や実通信・Process・DB実行はない。既存Secret/Egress37件と局所DB22件は繰り返していない。

結果と範囲は[正式Ticket](../../implementation-tasks/12-acceptance-scenarios/tickets/AWOP-12-07-security-recovery.md)および[attempt 11 Summary](../../implementation-tasks/summaries/tickets/12-acceptance-scenarios/AWOP-12-07/20261003T054016Z-worker-2-attempt-11.md)で追跡する。現認可下の実Process失効・実通信・実Backup復元等の横断E2Eを代替せず、25 Registry EntryはNOT_RUN、全体GateはNOT ACCEPTED、TicketはIN_PROGRESSを維持する。
