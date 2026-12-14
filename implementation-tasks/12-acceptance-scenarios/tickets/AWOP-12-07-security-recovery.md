# AWOP-12-07: Backup、Security、Egress否定試験

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[12](../../../requirements/12-acceptance-scenarios.md) AC-10、AC-17、AC-20、AC-21、20.1
- 対応AC：AC-10、AC-17、AC-20、AC-21、20.1
- 依存：AWOP-09、AWOP-10

## 第1フェーズの終了（2026-12-14）

第1リリース向けの追加試験を終了した。既存の局所試験の結果を保存し、未実施の横断試験は未実施のまま扱う。

## 目的

Project越境、Secret送信、未許可通信、Backup巻き戻しを横断E2Eで拒否する。

## 対象

- [ ] 参加前、退出後、別ProjectのAccessを試す
- [ ] Secret、未検査Artifact、未許可Providerと宛先を送信する
- [ ] Backup復元後に古いCredentialとResultを送る

## 対象外

- 外部Penetration Test

## 受け入れ条件

- [ ] 対象データと存在を取得できない
- [ ] Secretと未許可通信が外部へ出ない
- [ ] 復元前のSession、Credential、Command、Resultを受理しない

## 検証

- [ ] Multi-tenant否定E2E
- [ ] SecretとEgress否定E2E
- [ ] Restore世代E2E

## 実装メモ

合成したSecretとTest用Credentialだけを使う。実Credentialや非公開Repositoryの内容をFixtureへ含めない。

## Coordinator先行割当（2026-10-03）

AWOP-09とAWOP-10の個別基準機能はDONE、AWOP-10-09の実復元・横断受入は未完了。復元演習を10月9日後へ延期した決定を維持し、Runner側の既存Secret／Egress否定試験だけを先行する。Control Planeの局所57件は10-09-C0の記録へ参照し、本TicketのMulti-tenant／Restore E2E成功と扱わない。

- Group：`awop-release-readiness-20261003`
- 実行先Repository：`runner`、Environment Profile：`none`
- Group Branch：`coordination/awop-10-32-runtime-audit-20261002`、Base：`76a2b60a1378b9c225dc18ad8c7cf145401ac126`（採用main）、統合先：`main`、担当：割当Worker
- 最初にSource HEAD一致を確認する。他のWorkerのCandidate、Runbook、Control Plane検証、Evidence集約とWrite Scopeは非重複。

既存`tests/unit/awop-05-08-egress-policy.test.ts`、`awop-09-09-secret-scan-quarantine.test.ts`、`awop-09-09-secret-scanner-composition.test.ts`、`awop-09-09-secret-scanner-retry.test.ts`、`awop-09-09-secret-redaction-preview.test.ts`を中心に、未許可Provider／宛先、DNSのprivate address、Secret検出・未検査・再試行時に送信Portへ到達しない条件を確認する。対象Sourceと既存Assertionを読み、合成値と注入Portだけで完結する試験を選ぶ。実ネットワーク、DNS照会、外部サービス、Keychain、利用者HOME、VM起動、実Runnerの登録・停止・設定変更は行わない。

既存nodenvのNode 24.18.0と、通常Runner Checkoutの既存依存を読み取り再利用する。新規Worktreeに`node_modules`がない場合だけ同依存へのsymlinkを生成できる。既存依存／linkを上書きせず、Install、共有依存・lockfile変更、Native Build、署名・公証は行わない。既存TypeScript compilerで現在のSourceをfresh compileし、対象Testだけを実行する。生成したignoredな試験出力は今回の検証用とし、古い.test-dist／distの結果を流用しない。新しいTest／Fixture／Scriptや製品変更は追加しない。

結果をRepository相対`docs/validation/acceptance-security-local.md`へSource HEAD、Node、実行Command、pass／fail／skip、確認した境界、Fixture／Portの限界、未確認のMulti-tenant／Restore／実通信E2Eとして記録する。秘密値・Raw Log・接続URL・ローカル絶対Path、Artifactの複製は含めない。Commit／Push／Merge／Deploy、DB操作は行わない。今回の局所確認は本Ticket全体を完了できないため、成功時も`partial`で返す。

## Runner段階のWrite Scope（回収済み）

- `docs/validation/acceptance-security-local.md`

## Coordinator回収（2026-10-03）

Worker-3のpartial Report、Source HEADとScope内の検証記録を確認して回収した。指定Runner BaseでTypeScript 6.0.3によるfresh compileとNode 24.18.0の対象5 Fileを実行し、37 pass／0 fail／0 skip。未許可宛先／Provider、private DNS結果、検査失敗／未検査／Secret検出、Receipt不一致・再試行の送信拒否を注入Portで確認した。新しいTest・製品変更・外部通信・依存取得はない。

Control Planeの57件と合わせて局所94件成功だが、実環境の通信遮断、Multi-tenant横断E2E、実Backup復元後の旧認証・結果拒否は未確認。RegistryのAC全条件を成功へ変更せず、IN_PROGRESSを維持する。実Backup／復元は10月9日後の延期を守る。

## 継続割当：Control Plane否定Integrationの実行準備（2026-10-03）

利用者の継続依頼に基づき、未確認のProject越境・参加資格・ArtifactのServer側境界を既存Integrationで補う。今回のGroup／Group Branchは上記を継続し、実行先は`control-plane`、Profileは`none`、Baseは`a3de1ca8d973bf37ca54a3c6a5c32651644e0b9d`、統合先は`develop`、担当は割当Worker。C0の既存Fixture修正とCandidate Build出力・検証文書は保持する。他Workerのspec文書とは非重複。

今回は既存Testを読み取り確認し、Coordinatorが隔離DBで非Skip実行できる有限の一覧を用意する。候補は`tests/integration/awop-01-04-project-scope.test.ts`、`awop-02-07-project-scope.test.ts`、`awop-02-08-project-access-production.test.ts`、`awop-09-06-runner-gate-scope-revocation.test.ts`、`awop-09-08-artifact-storage.test.ts`。各Fileについて、実際のAssertion、実DB／注入Portの境界、Case数、環境Opt-in、Schema作成・Migration・Cleanupと残存確認、public Schema／Role／Databaseの変更有無、外部接続・実Credential・HOME／VM操作の有無を確認する。schema固定や危険な副作用があれば実行不可として具体化し、安全なFileだけを選ぶ。

Source HEADと既存差分を確認する。採用Sourceの成功済みC0非DB57件・Integration15件、Runner37件、Buildを再実行しない。全体Suite、Test新設、製品・既存Test修正、依存取得、Prisma生成、DB操作、実通信、外部API、Commit／Push／Merge／Deployを行わない。Nodeや依存を検索する必要はない。既存Testの静的確認のみでよい。

結果を`docs/validation/acceptance-security-control-plane.md`に、実行候補と除外理由、安全な隔離手順、ACとの対応、実行前の未確認、最小の次の実行を記す。一般IntegrationをHTTP／Browser／Runner横断E2Eとして過大表現しない。秘密値・具体接続URL・Raw Log・絶対Path・Artifact複製を含めない。正式Ticket／SummaryをWorkerが編集せず、今回はpartialで返す。

## Coordinator実行結果と継続修正（2026-10-03）

[attempt 3 Summary](../../summaries/tickets/12-acceptance-scenarios/AWOP-12-07/20261003T012247Z-worker-1-attempt-03.md)を回収した。02-07の接続はTEST_DATABASE_URLをそのままPrismaへ渡し、publicへ固定しないため、Coordinatorは専用loopback awop_test内の新規隔離Schemaで実行した。69 Migrationの適用完了とSQL checksum一致、Restore generation 0を確認した。02-08／09-08はそれぞれの専用子Schemaを用いた。3 Fileを直列実行した結果、22件中19 pass／3 fail／0 skip。今回所有した外側Schemaと依存symlinkは削除・解除確認済み。実環境・外部サービスへ接続していない。

02-07の2件はProject fixture cleanupでproject_automation_settings_project_id_fkey（SQLSTATE 23503）。02-08の1件はassertCollisionFailureRollsBackで期待503に対し400。09-08の19件は成功しており、同Snapshotで再実行しない。失敗はE2E未確認と区別し、IN_PROGRESSを維持する。

同Group／Branch／Sourceでcontrol-plane、Profile noneに再割当する。Workerは対象2 FileのAssertionと正式契約・現Sourceを読み、Fixture cleanupと衝突Requestの現契約不整合を切り分ける。02-07は所有Project fixtureだけの関連設定削除を順序に追加できる。02-08は400の入力拒否理由を現Parserと照合し、現契約に合う合成Requestを直す。503期待・rollback／権限／越境Assertionを削除・弱化しない。製品欠陥が根拠付きで判明した場合は製品修正せず具体的根拠を返す。

DB実行・Build・依存取得・Prisma生成・外部操作は禁止。Node 24と既存依存による対象Fileを明示したnoEmit型検査のみ行う。依存symlinkは必要時のみ生成し所有linkだけ解除する。既存C0修正・出力・他者文書を保持する。Reportは変更理由と差分、型検査、Coordinatorによる2 File再検証の必要性を記録する。文書中の02-07 public固定の誤記も訂正する。全体E2E／実Backup復元／実通信は未確認のpartial。

## Fixture修正段階のWrite Scope（回収済み）

- `tests/integration/awop-02-07-project-scope.test.ts`
- `tests/integration/awop-02-08-project-access-production.test.ts`
- `docs/validation/acceptance-security-control-plane.md`

## 追加実行の境界確認（2026-10-03）

02-08／09-08が作る名前空間prefixの残存Schemaを読み取り確認し、0件だった。試験のAudit append-only guard確認と外側Schema削除に加え、子Schemaの後始末も確認した。既存Schemaは削除していない。

09-06の合成Process否定Integrationは、固定Control Planeの対象Fileと通常CheckoutのSource hash一致を確認して起動したが、旧monorepoの`@/src/local-runner/egress-policy.js`が現在の所有Repositoryに存在せずmodule解決で停止した。5 Caseは未実行で、Task失効／再送拒否成功と扱わない。実サービス／VM／外部通信は起動していない。これは試験入口の移管不整合であり製品の認可欠陥を示さない。跨Repositoryの恣意的Alias追加や製品Source複製で回避せず、今回の残確認として保存する。

## Coordinator再検証と限定retry（2026-10-03、attempt 4）

[attempt 4 Summary](../../summaries/tickets/12-acceptance-scenarios/AWOP-12-07/20261003T013916Z-worker-1-attempt-04.md)と実差分を確認して回収した。既存依存を再利用し対象2 Fileを明示したnoEmit型検査は成功、診断0。既存503衝突rollbackのAssertionは有効Role変更へ移し、旧Permission編集の400拒否と状態不変も維持した。固定RoleのDONE契約に一致する。

新規隔離Schemaで69 Migration完了・checksum一致・generation 0を確認して対象2 Fileを直列実行した。3 Case中1 pass／2 fail／0 skip。02-08は成功。02-07はcleanup外部キー失敗が解消し、元のClaim予約処理にADMISSION_POLICY_INCOMPLETE（Claim reservation persistence failed）が現れた。1件目は予約成功期待で拒否、2件目は意図する予約衝突より前の同拒否となった。新しい失敗を成功へ補正しない。外側Schemaと所有依存linkは後始末確認済み。

同じcontrol-plane／Profile none／Group／Branch／Baseで限定retryする。対象は02-07のFixtureと検証文書だけ。現Admission policy、Claim reservationのtyped error causeと永続制約、該当要件・受入済み契約を読む。Fixtureの欠けた関連行／入力／現権限等を具体化し、現契約に合う最小修正を行う。越境拒否、失効、予約成功、原子的rollback、衝突拒否Assertionを弱めず、意図した失敗点へ到達させる。製品欠陥なら製品を変更せず根拠を返す。成功済み02-08／09-08は保持し変更・再実行しない。

通常Control Plane Checkoutの既存node_modulesを読み取り利用し、必要時だけ所有symlinkを生成・解除する。対象02-07を明示するnoEmit型検査を行う。DB／Build／Install／Prisma生成／製品変更／外部操作は禁止。全体未確認のpartialで返す。型検査が実行不可なら不足を正確に記録する。

## Coordinator再検証（2026-10-03、attempt 5）

[attempt 5 Summary](../../summaries/tickets/12-acceptance-scenarios/AWOP-12-07/20261003T014610Z-worker-1-attempt-05.md)と差分を回収した。Generic durable receiptの現Sourceは有限Admission policyを必須とし、追加Fixture設定はその前提に一致する。対象02-07のnoEmit型検査は成功・診断0。新規隔離Schemaの69 Migration／checksum／generation 0を確認して2 Caseを再実行したが、0 pass／2 fail／0 skip。ADMISSION_POLICY_INCOMPLETEは解消し、現Conflict再検査でCLAIM_RESERVATION_INELIGIBLEへ進んだ。1件目のstackはclaim-reservation-transaction.ts:521、recheckConflictDecisionのConflictDecisionApplicationValidationErrorを変換する位置。2件目も意図した予約衝突の前に拒否された。外側Schemaと所有依存linkの後始末を確認した。

同条件・同Scopeで次の限定retryを行う。Fixtureのpersisted conflict decision／input snapshot／task contract／Map等が現在のrecheckConflictDecision契約を満たすか読む。validationに必要な欠落・古い関連情報を具体化し、Fixtureだけ最小修正する。Conflict再検査を省略・stubで無条件許可・Assertion緩和しない。製品欠陥なら製品修正せず根拠を返す。成功済み02-08／09-08、C0差分、他者文書を保持する。DB実行・Build・Install・Prisma生成・製品変更・外部操作は禁止。既存依存を利用した明示FileのnoEmitだけ行い、未実行なら理由を正確に記録する。全体未確認のpartialで返す。

## Coordinator再検証（2026-10-03、attempt 6）

[attempt 6 Summary](../../summaries/tickets/12-acceptance-scenarios/AWOP-12-07/20261003T022101Z-worker-1-attempt-06.md)と実差分を確認して回収した。persisted Conflict Decisionを現在DB Snapshotから生成する変更で、再検査をstubや無条件許可で回避していない。対象FileのNode 24／現TypeScript noEmitはCoordinatorが既存依存を用いて成功・診断0を確認した。新規隔離Schemaの69 Migration完了・checksum一致・generation 0後に2 Case実行、0 pass／2 fail／0 skip。CONFLICT_SNAPSHOT_REQUIRED_VERSION_MISSINGがreadConflictSnapshotのconflict-snapshot.ts:488で発生した。同箇所はtaskRepositoriesまたはtaskImpactsの欠落を拒否し、直後は対象Task自身のtaskImpactを必須とする。外側Schema・所有依存linkの後始末を確認した。

同条件・同Scopeで限定retryする。02-07のFixtureについて実Task RepositoryとTask Impact、参照Map Version／Map Nodeの永続行が現Snapshot読取に足りるか、Schema・既存Snapshot Integrationの安全なFixtureと照合する。該当Project・Taskだけに合成関連行を作成し、依存順の後始末を補う。必要なMap Kind／status／digest／参照整合を現契約に合わせ、Conflict Snapshot検査、予約衝突・越境・rollback Assertionは省略しない。合成NO_CONFLICTはSnapshot整合を備えたTest Decisionに限り、製品判定の成功Evidenceと扱わない。

製品Source・Migration・成功済み02-08／09-08・C0差分は変更しない。DB実行・Build・Install・Prisma生成・外部操作は禁止。通常Checkoutの既存node_modulesへの所有symlinkを利用して対象Fileを明示したnoEmitを行える。成功済みSource検証の再実行を広げない。全体未確認のpartialで返す。

## Coordinator再検証（2026-10-03、attempt 7）

[attempt 7 Summary](../../summaries/tickets/12-acceptance-scenarios/AWOP-12-07/20261003T022938Z-worker-1-attempt-07.md)と実差分を確認して回収した。Task Repository、Task Impact、Map関連行はFixture所有のProject／Taskに限定され、Conflict／越境／衝突／rollback Assertionは保持されている。対象FileのnoEmit型検査成功・診断0。新規隔離Schemaの69 Migration完了・checksum一致・generation 0後の2 Caseは0 pass／2 fail／0 skip、Map Version fixture挿入時のSQLSTATE 23502で停止した。初期Migrationのmap_versions.updated_atはNOT NULLかつdefaultなしだが、新しいINSERTに同Fieldがない。生成されるMap Version行の更新時刻がNULLとなる。Fixture作成transactionはrollbackされ、外側Schemaと所有依存linkも後始末確認済み。

同条件・同Scopeで限定retryする。Map VersionのINSERTに既存Fixtureの合成timestampをupdated_atへ明示する。新規SQL INSERTについて現Migrationの必須Field・default・CHECK・FKを併せて静的確認し、他にも明白なFixture欠落があればFixture内だけ補う。製品Source・Migration・既存Assertion・成功済み02-08／09-08・C0差分は変更しない。DB／Build／Install／Prisma生成／外部操作は禁止。対象Fileの明示noEmitは通常Checkoutの既存依存を所有symlinkで再利用できる。全体未確認のpartialで返す。

## Coordinator再検証（2026-10-03、attempt 8）

[attempt 8 Summary](../../summaries/tickets/12-acceptance-scenarios/AWOP-12-07/20261003T024424Z-worker-1-attempt-08.md)と実差分を回収した。Map Versionのupdated_atは既存Fixture timestampで明示され、既存Assertionは保持されている。対象FileのnoEmitはCoordinator側で成功・診断0。新規隔離Schemaの69 Migration／checksum／generation 0確認後、2 Caseは0 pass／2 fail／0 skip。SQL Fixture挿入は進み、createConflictDecisionでINCOMPLETE_REFERENCEとなった。conflict-decision.ts:350はtargetNodeIdsが空の場合に拒否する箇所。追加helperはtargetNodeIds: []を渡しており、作成した対象Task ImpactのMap Nodeを参照していない。外側Schemaと所有依存linkの後始末を確認した。

同条件・同Scopeで限定retryする。persistCurrentNoConflictDecisionのtargetNodeIdsを、現在Snapshotに存在し対象TaskのImpactが参照する合成Map Node IDへ合わせる。createConflictDecision／Repository.create／recheckConflictDecisionのFactory入力全体を読み、他の必須Fieldや参照不整合がないか併せて静的確認する。Map関連行・保存Decision・Eligibilityの参照関係を保持し、Factory検査や再検査を省略しない。合成NO_CONFLICTを製品判定の成功と扱わない。予約成功・衝突拒否・越境・原子的rollbackのAssertionは維持する。

依存の実体は実行Worktreeから相対`../../../../../awop-control-plane/node_modules`にある通常Checkoutで、Node 24自身のPATH上tscの有無と別である。必要時だけその既存ディレクトリへの所有node_modules symlinkを作成し、Node 24で同依存内typescript/bin/tscを起動して対象Fileを明示したnoEmitを行える。型検査対象にflat Integration Fileを必ず含める。依存Install／共有依存の書込み／Prisma生成は禁止し、所有linkだけ解除する。

DB／Build／製品Source／Migration／成功済み02-08／09-08／C0差分／外部操作は変更・実行しない。全体未確認のpartialで返す。

## 局所DB Fixture段階のWrite Scope（回収済み）

- `tests/integration/awop-02-07-project-scope.test.ts`
- `docs/validation/acceptance-security-control-plane.md`

## Coordinator局所DB確認完了（2026-10-03、attempt 9）

[attempt 9 Summary](../../summaries/tickets/12-acceptance-scenarios/AWOP-12-07/20261003T025313Z-worker-1-attempt-09.md)と実差分を確認して回収した。対象Map Nodeは現在Snapshotの対象Task Impactから取得し、Factory／Repository／永続Conflict再検査を通る。Node 24.18.0・TypeScript 6.0.3で対象Integration Fileを明示したnoEmit型検査はWorker・Coordinatorとも成功、診断0。前回までの失敗は履歴として保持する。

専用loopback Test DB内の新規隔離Schemaで、69 Migration全件完了・SQL checksum一致・Restore generation 0を確認して02-07だけを実行した。2 pass／0 fail／0 skip。Project越境・失効の拒否、同じProjectのQueue／Artifact判断、予約衝突時のQueue／Artifact／Auditの原子的rollbackを既存Assertionで確認した。終了後もcurrent generation 0、今回所有したSchemaの不存在と依存symlink解除を確認した。

今回追加した局所DB確認は02-07の2件、変更後の02-08の1件、変更なし09-08の19件、計22件が成功した。成功済み02-08／09-08を繰り返していない。検証されたTest内容のSHA-256は以下。製品Source・Migrationは変更していない。

| Test | SHA-256 |
| --- | --- |
| `tests/integration/awop-02-07-project-scope.test.ts` | `4418b98aa4dba90f6c678c4213c6527911c8257e4790d06e69885f52bdf82e3a` |
| `tests/integration/awop-02-08-project-access-production.test.ts` | `bc6fe953be06a7eb045aaefa48928c7a2c8313537841492fa3db917dd656fb99` |
| `tests/integration/awop-09-08-artifact-storage.test.ts` | `17f81a1da4346dd80074372f366a05d483c31c610c26ae53fcd8fce65ccaf6e3` |

これは局所DBの回帰確認で、合成NO_CONFLICT判断はFixtureに限る。Multi-tenant横断E2E、招待受諾、実Secret／Egress送信拒否、実Backup復元後の旧Session／Credential／Command／Result拒否は未確認。旧Importで停止した09-06の5 Caseも未実行として保持する。RegistryをPASSへ変更せず、全体AC・TicketはIN_PROGRESSを維持し、_acceptは実行しない。実Backup／復元は10月9日終了後の延期を守る。

## 継続割当：失効／再送拒否試験の現所有境界確認（2026-10-03）

局所DB22件の成功は維持し、同Snapshotで繰り返さない。今回の実行先はrunner、Profile none、Base 76a2b60a1378b9c225dc18ad8c7cf145401ac126、統合先main。同Group／Branchを継続し、11-01のControl Plane Build入口確認とScopeは非重複。

Control Planeの旧09-06 Integrationはsrc/local-runner Import不在で5 Case実行前に停止した。これを外部環境待ちと断定せず、現Runner Sourceと既存Testで同じ現行要件の失効／in-flight resend／durable replay／原子的状態rollbackのどこまで確認できるか静的照合する。移管前のProject Provider／Adapter許可Modelを現行固定Role・利用者側CLI選択へ復活させない。DONEの09-21／09-22やC11等を再開しない。

旧TestのAssertionと現契約を読む。既存Runner Testに現要件を直接検証する未実行の候補があれば、File／Case名・現境界・実行層・否定Assertion・副作用と必要な局所入力を有限に示す。追加のMock Testを実E2E代わりに作らず、Script／Test／製品の移管・複製・修正・新設は今回行わない。旧Testが廃止契約だけを固定している部分は実行対象にしない理由を示し、必要な現行検証が欠ける部分と分ける。

Build／Test／DB／Install／VM／実CLI／実Runner／Keychain／外部通信は今回行わない。成功済み37件のSecret/Egress局所試験も繰り返さない。現Source・差分・所有Repositoryを確認し、docs/validation/scope-revocation-validation-ownership.mdに限定した準備結果と次の最小実行を記録する。秘密値・Raw Log・接続値・絶対Pathは載せずpartialで返す。全体実E2E／復元は未確認のまま。

## Coordinator回収と現契約の局所再送拒否確認（2026-10-03、attempt 10）

[attempt 10 Summary](../../summaries/tickets/12-acceptance-scenarios/AWOP-12-07/20261003T053050Z-worker-2-attempt-10.md)と文書を回収した。旧09-06は廃止されたProject Provider／Adapter権限とProcess失効を組み合わせており、要件12 AC-21の現行契約では個別Project Provider許可を要求しない。旧ImportのAlias追加・旧Model復活で代用しない。現在のJournal identity／並行重複／再接続拒否の既存3 Caseを局所確認として先行する。現Control Plane認可下の実Process失効、実Backup復元、旧Credential等の横断拒否は別の未確認として残す。

同Group／Branch／runner／Profile none／Base 76a2b60a1378b9c225dc18ad8c7cf145401ac126で、次の3 Caseだけを実行する。

- tests/unit/awop-05-06-idempotent-receive-replay.test.ts: runs a received operation once even when the same receive is concurrent
- 同File: does not replay a Result from an old Execution, Session, or restore generation
- tests/unit/awop-05-09-reconnect-reconcile.test.ts: stale Execution and restore-generation requests wait before creating an Execution

Sourceと現Assertion・注入Portを読み、実FS／ネットワーク／子Processが起動しないことを再確認する。Node 24.18.0と通常Runnerの既存依存（実行Worktreeから../../../../../awop-runner/node_modules）を読み取り利用できる。必要時だけ所有node_modules symlinkを作り、終了時に所有linkだけ解除する。依存Installは行わない。

既存tsconfig.test.jsonを基礎にfresh compileし、出力は新規の.test-dist/awop-12-07-scope/へ限定する。既存.test-distの他出力を削除・上書きしない。同領域が既にある場合は上書きせず報告する。生成Compiler設定が必要なら同所有領域に置き、対象2 Fileを明示する。TypeScript Source／Testを変更しない。Nodeのtest-name-patternで上記3 Caseを完全一致に絞り、File全体／成功済み37件／DONEの09-21・09-22試験を再実行しない。pattern除外と機能的skipを区別して報告し、対象3件すべてが実際に実行されたことを確認する。

native Build・DB・実Runner／CLI・VM・Keychain・実Git・外部通信・新Test・製品Source変更は禁止。結果は既存所有確認文書へSource／Node／TS／Command／対象名／pass-fail-skip／注入境界と実E2E未確認として記録する。秘密値・Raw Log・具体URL・絶対Pathは記載せず、全体未確認のpartialで返す。

## Write Scope

- `docs/validation/scope-revocation-validation-ownership.md`
- `.test-dist/awop-12-07-scope/`
- `node_modules/`

## Coordinator局所Runner確認（2026-10-03、attempt 11）

[attempt 11 Summary](../../summaries/tickets/12-acceptance-scenarios/AWOP-12-07/20261003T054016Z-worker-2-attempt-11.md)、現Runner文書、対象Compiler設定と差分を確認して回収した。Node 24.18.0／TypeScript 6.0.3で対象2 Fileを新規専用出力先へfresh compileし、上記完全一致の3 Caseは3 pass／0 fail／0 functional skip。対象外Caseはpatternで除外され、実行成功件数へ含めていない。Journalの旧Execution／Session／Restore generation Result拒否、並行重複時の副作用1回、古いExecution／generationの再接続時にExecution再開を呼ばないことを既存Assertionで確認した。

注入in-memory filesystemと合成Portだけの局所Unit確認で、実Git・Process・ネットワーク・DB・VM・Keychainは使用していない。製品Source／Testは変更せず、所有依存symlinkは解除済み。成功済み37件と局所DB22件は繰り返していない。現認可下の実Process失効、実通信・招待受諾・Project越境・実Backup復元後の旧Credential／Command／Result拒否を含む横断E2Eは未確認。RegistryはNOT_RUN、TicketはIN_PROGRESSを維持し、_acceptは実行しない。実復元の延期条件を保持する。
