# Release Operations Runbook

本書は既存のStaging Deploy、Rollback判断、Backup Restore、Migration、Demo reset手順をRelease順にたどる入口である。各リンク先の技術手順を正本とし、ここでは別のDeploy／復旧Orchestratorを定義しない。

## 適用範囲と共通ルール

- 2026-10-09のハッカソンDemoでは、運用担当の決定により実Backup取得・復元演習を初回Demoの受入条件から外し、終了後に実施する。演習の未実施だけを理由に初回Demoを止めない。これは要件19.5の本番Release Readiness条件を変更しない。本番公開・Release Readiness PASSには同要件の全条件を適用し、初回Demoの判定と混同しない。
- Release責任者は操作対象、Release ID、対象Commit、担当者、承認済みEvidence保存先を開始前に記録する。Evidence保存先が決まっていなければDeployを始めない。
- [Release Candidate記録](./release-candidate.md)をRelease対象の正本として先に確認する。記録がない、必須のSource CommitまたはBuild／Migration情報が未確定、実行対象と記録が不一致の場合はDeployを開始しない。各Runtimeの採用CommitとCandidate選定理由は同記録に従い、別のCommitを推測で選ばない。
- 操作ごとの所要時間は実測値がないため未確認とする。各工程の開始・終了時刻を記録し、演習後に実測所要時間を追記する。所要時間を根拠なく見積もらない。
- Secret、Credential、接続URL、Raw Log、個人情報はRunbookやEvidenceへ複写しない。結果、対象Release／Commit、時刻、検査項目、判定、停止理由だけを残す。
- 対象、Database状態、Schema互換性、承認、またはEvidence保存先が不明なら停止する。停止は安全な結果であり、推測で続行しない。
- この手順の証跡は、Release IDに紐づくAWOP Projectの承認済みRelease Evidence記録へ保存する。Restore演習では復旧Runbook所定の安全な項目も同じ記録へ転記する。正式な保存先が未設定ならCoordinatorが指定するまで実操作を開始しない。

## Release順

| 順 | 手順 | 判断・停止条件 | 所要時間 | Evidence |
| --- | --- | --- | --- | --- |
| 1 | Readiness Gate | 本番公開では要件19.5のFeature Freeze、受け入れシナリオ、Security、Demo、Backup／復旧をすべて確認し、Blocker、未検証の互換性、承認値との不一致があれば公開しない。2026-10-09の初回Demoは別判定とし、延期した実Backup取得・復元演習の未実施だけを停止理由にしない。 | 未計測。開始・終了時刻を記録 | Gate項目ごとのPASS／FAIL／未確認、Release CandidateとCommit、Blocker |
| 2 | Deploy | [Release Candidate記録](./release-candidate.md)の対象Commitと一致することを確認してから、WebとControl Planeをまとめて、または一方だけDeployする。Preflight、Migration、Healthが失敗したら停止し、Resetや自動Rollbackをしない。 | 未計測。component別に記録 | Deploy対象、CandidateとCommitの照合、結果、HealthとMigration確認結果、開始・終了時刻 |
| 3 | Post-deploy確認 | Deploy対象と稼働Releaseを照合し、Health、Migration状態、必要な利用者導線を確認する。異常なら新規Executionと外部書込みを止め、手順4へ進む。 | 未計測。開始・終了時刻を記録 | 確認項目、判定、障害発生時刻 |
| 4 | 障害判断／RollbackまたはRestore | Rollback判断Runbookの分岐を使う。互換性が確認できる場合だけApplication Rollback。Restoreを選んだ場合はControl Plane Backup復旧Runbook Step 1へ移る。状態不明なら停止継続。 | 未計測。復旧RTOは復旧Runbookの区間で実測 | 選択分岐と理由、Migration Version、再開Gate。Restore時はGeneration ID等の指定項目 |
| 5 | Demo準備と確認 | まずローカルFixtureを指定Workspaceだけに再生成して手順を確認する。実AWOP Demo Projectの初期化は、必要な承認・対象・Credential保管・Cleanup計画が揃い、別端末での確認が可能な場合に限る。 | 未計測。Fixtureと実環境演習を別に記録 | Fixture／実環境の区別、Workspaceまたは承認済みProject識別子、結果、開始・終了時刻 |
| 6 | 公開または代替説明 | 全Readiness条件を満たした場合だけ公開・展示を進める。未達またはLive Demo停止時は、利用者へ停止中であることと確認済み範囲を説明し、未確認の動作を成功と説明しない。 | 未計測。説明開始・終了時刻を記録 | 公開判断、停止理由、実際に説明した代替内容 |

## 1. Readiness Gate

本番公開または本番Release Readiness PASSを判断する場合、責任者は要件[19.5](../../requirements/11-release-plan.md#195-feature-freezeとrelease-readiness)、[Release Candidate記録](./release-candidate.md)と関連受入Evidenceを照合し、以下をすべて確認する。Candidate記録がない、採用Commitと対象Releaseが一致しない、またはBuild／Migrationの識別情報が欠ける場合はDeployまたはPASS判定へ進まない。10月9日の初回Demoは別に判定し、延期された実Backup取得・復元演習の証跡がないことだけでは停止しない。ただし、Demoを本番Release Readiness PASSとして記録してはならない。

- Feature Freeze条件と20章の受け入れシナリオEvidenceが揃っている。
- Security、Project間分離、Task二重実行防止、停止前Execution拒否、Secret送信防止の検証が成功している。
- Runner配布入口と配布物の署名、notarization、checksum、対応環境が要件どおり確認されている。
- VPS、Domain、Backupの構成・価格・Data配置・保存時暗号化・TLS・非公開設定・最小権限・復元可能性を契約またはResource作成の直前に再確認している。B-07承認値と異なる場合は操作せずDecisionをOPENへ戻す。
- DB／Artifact Backupからの復旧、VPS再起動後の照合、Rollback条件、Migration状態が確認されている。
- Demoシナリオが同じ環境で3回連続成功し、初回利用とDemo復旧手順の別端末確認が完了している。
- Evidence保存先、Release ID、担当者と各操作の承認が明確である。

本番公開では一つでも未確認または失敗なら保留し、未確認項目と次の担当者を記録する。10月9日のDemoも、実環境のHealth、安全性、Demo初期化と説明に必要な確認が未達なら保留する。Runbook草案やローカルFixtureの成功を、実環境の受入Evidenceとして扱わない。

## 2. Deploy

### 対象と事前確認

`deployment/staging/README.md`をDeploy手順の正本とする。対象Release／Commit、component、承認済みStaging環境、Workflow実行者、Evidence保存先を照合する。CandidateのWeb／Control Plane CommitをStagingのSourceとして固定し、Runbookの入口以外でCommitを選び直さない。GitHub上の操作は対象Repositoryと操作権限が別途承認された担当者が行う。

手動Deployでは中央Repositoryから静的確認とfixture確認の後、両componentをDeployする場合は`deploy:staging`、片方だけの場合は対象別Commandを使う。両componentは独立したDeployとして並列処理される。Deploy操作の承認と実行環境は別途必要である。

```sh
npm run check:deployment
npm run test:deployment
npm run deploy:staging
```

片方だけをDeployする場合は、次のいずれか一つを選ぶ。

```sh
npm run deploy:staging:web
npm run deploy:staging:control-plane
```

本番相当の公開操作は、Stagingの結果だけで成功と判定しない。要件のReadiness Gateと承認を満たし、正式な本番手順と対象が別途確定している場合だけ、その手順へ進む。

### 停止条件

- 静的検査またはDeploy fixture検証が失敗した。
- Artifactの対象component、Repository、branch、full SHAが承認対象と一致しない。
- Control Planeの事前／事後Migration status、起動、localまたはpublic Healthのいずれかが失敗した。
- Web DeployでControl Plane／Migrationへ、Control Plane DeployでWebへ意図しない影響が見つかった。
- 失敗後に対象Release、DB状態、部分適用の有無を判断できない。

失敗時は後続Deployを行わず、Reset、Migration編集、推測によるresolve、自動Rollbackを行わない。新規Executionと外部書込みを停止し、次節の障害判断へ進む。

## 3. Post-deploy確認

Deploy手順に記載された対象ComponentのHealthとRelease情報を確認し、稼働Release ID／CommitがCandidate記録とDeploy manifestの双方に一致することを照合する。Control PlaneではMigration statusと公開Healthを含める。Deploy成功だけではRelease Readiness PASSにしない。Applicationから利用する主要導線、Runner接続、必要なBrowser再認証や状態照合をReadiness条件に応じて確認し、結果をRelease Evidenceへ記録する。

異常、Migration不整合、Data不整合、または外部副作用が未確認の場合、新規Execution、Commit／Push／PR作成、Artifact登録、Migration追加適用を止める。異常を解消できるまで停止状態を保つ。

## 4. 障害判断、Rollback、Restore

障害時は[Rollback / Recovery 判断Runbook](./rollback-recovery-decision.md)だけを入口判断として使う。

1. 新規Execution、外部書込み、追加Migrationを停止する。
2. DB／Migration履歴、適用Version、Checksum、対象ReleaseをRead-onlyで確認する。
3. 現Schemaと直前の検証済みReleaseの互換性を確認する。
4. Applicationだけの問題で、直前Releaseが現Schemaと互換な場合に限り、Runbook所定のApplication Rollbackを選ぶ。Schemaを逆Migrationしない。
5. 安全な前進修正が可能なら、既存Migrationを変更せず、新しいforward MigrationまたはApplication修正を選ぶ。
6. 検証済みRestore Candidateがあり、Backup整合点までのData巻戻しが許容される場合だけ、[Control Plane Backup復旧Runbook](./control-plane-recovery.md)のStep 1から復元する。

DB状態、互換性、Restore Candidate、Data損失の影響のいずれかが不明なら停止継続とする。Restoreの詳細操作を本書から再構成しない。Restore後は復旧Runbookの全再開Gateを通過するまでExecutionや外部書込みを再開しない。

Migration失敗のTree、適用、失敗状態の詳細は[Migration・制約・復旧手順](./migration-recovery.md)に従う。Test DB以外へResetを適用しない。既存Migrationを書き換えない。

## 5. Demo初期化と疎通確認

### ローカルDemo Project

[Demo Projectの再生成](./demo-project-reset.md)を正本とする。選択したControl Plane Release Candidateの`package.json`に`demo:project:create`が存在することを確認できた場合に限り、そのCommandで専用ローカルDBに新規DEMO Projectを作成する。2026-10-03に指定されたControl Plane Source Commit `a3de1ca8d973bf37ca54a3c6a5c32651644e0b9d`にはこのScriptがあるが、異なるCandidate、欠落したScript、または不一致のSourceでは代替Commandや旧Reset Scriptを推測せず停止し、Demo準備未完了として記録する。仕様Repositoryの旧`demo/`は削除済みであり、固定Sourceは別Repositoryの`awop-work/awop-demo`で管理する。

DEMO種別、管理者、Map Version 0、作成時の自動Commit／Push／Draft PR設定ONを確認する。既存ProjectのTaskやMapを消して再利用しない。局所作成と初期解析の検証をRequestからDONEまでのDemo成功として扱わない。

Demo用Release Candidateが指定Source Commitを含み、同じCandidateの専用DBを使えることを確認する。古いmainにCommandがないという情報や過去の受入Commitだけを根拠に、採用Candidateの内容を推測しない。

### 実AWOP Demo Project

実環境のDemo初期化は、Demo Project再生成手順の前提が満たされるまで実施しない。Coordinator承認済みの使い捨て非本番環境、正確なProject／owner／role、承認済みRemote・immutable source commit・base branch、Demo Repositoryだけに範囲を絞ったGit credentialのSecret Store登録、Projectの新規作成、Artifact保持、Cleanup担当・期限・手順が揃っていることを先に確認する。

許可された環境で新規Projectを作成し、別端末からMap Version 0の由来、通常WorkflowのCommit／Push／Draft PR、生成Recordを確認する。承認範囲外のProject、branch、PR、Artifactには触れない。Acceptance後は合意済みCleanupを実行し、その結果もEvidenceへ記録する。未承認、Credential不備、Cleanup計画なし、または対象不明なら実操作せず、未実施として報告する。

## 6. Live Demo停止時の説明

サービス停止、Deploy失敗、Reset未承認、Acceptance未完了のときは、Live Demoを成功したように進めない。説明担当者は次を伝える。

1. 現在Live Demoを実行できないこと。
2. 確認済みの状態と未確認の範囲。
3. 影響を受ける操作（例: Task実行、Commit／Push／Draft PR）のうち、実際に確認できたもの。
4. 復旧判断中であること、または次の確認を行う担当者。

ローカルFixtureを見せる場合は「合成データのローカル再現」であることを明示し、実AWOP Projectや外部Git操作の証拠として扱わない。静止画、録画、成功例を使う場合は、実データ・Credentialを含まない事前承認済み素材に限り、撮影時点とLive状態が異なることを説明する。承認済み素材がなければ口頭説明のみとし、未確認の復旧時刻を約束しない。

## 検証状況

別担当者による手順の読み取り確認と、次節のローカル演習は完了している。実Staging／別端末での再現確認、初期解析を含む実Demo、全工程の所要時間は未確認である。実Backup取得・復元演習は10月9日後に行う。未実施の演習や実測をRelease ReadinessのPASSとして扱わない。

### ローカルで確認した演習（2026-10-01）

別担当Workerによる手順の読み取り確認は完了。以下の演習はローカルで行い、Stagingでの再現確認と区別する。

| 演習 | 入力と実行範囲 | 結果 | 所要時間 |
| --- | --- | --- | --- |
| Application Rollback | 既存Deploy ScriptのローカルHost Fixture。現Schemaが互換な直前の成功Releaseへ戻し、Health・Schemaを照合 | 対象Case成功。不明Schemaでの拒否を含む判断Case 4件も成功。VPS・実サービスには接続しない | 成功経路Caseは約4.05秒。Stagingの復旧時間ではない |
| Demo Project作成1回目 | 受入済みControl Plane PR #119の`e672b13c`を一時Export・Compileし、既存Demo作成CLIを合成Ownerだけの使い捨てPostgreSQLで実行 | 新規Project、DEMO、管理者Membership、Map v0、自動化3項目ON | 約0.99秒。Migration・Compile時間を含まない |
| Demo Project作成2回目 | 同じSource・Owner・使い捨てDBで新規Projectを追加 | 前回と別Project。合計Project 2、DEMO設定一致2、Map v0 2、Membership 2、Task 0 | 約0.29秒。Migration・Compile時間を含まない |

作成CLIの前に既存Userとcurrent Restore Generationが必要。今回のOwnerは演習専用の合成Userを準備し、Migrationは空の使い捨てDBだけへ適用した。実利用者のDB・認証・Stagingは使っていない。固定SourceのCompile後に同じCLI entrypointを直接実行し、共有node_modulesのPrisma再生成は行っていない。標準npm Commandによる環境セットアップ全体の再現、通常Runnerの初期解析、Request→DONE、別端末の実演習は未確認である。
