# Release Operations Runbook

配布の事前確認から、配布後の確認、障害判断までを扱う。環境別の操作は各配布手順に従う。

## 適用範囲と共通ルール

- Release責任者は操作対象、Release ID、対象Commit、担当者、承認済みEvidence保存先を開始前に記録する。Evidence保存先が決まっていなければDeployを始めない。
- 対象環境の配布手順で、通知されたRepositoryとマージコミットを確認する。運用記録に候補を指定する場合は、その記録と配布対象を照合する。[Staging配布](https://github.com/awop-work/awop-ops/blob/main/deployment/staging/README.md)・[本番配布](https://github.com/awop-work/awop-ops/blob/main/deployment/production/README.md)
- 各工程の開始・終了時刻、判定、停止理由を記録する。Demo用Fixtureと実環境の記録は区別し、復旧時間は復旧Runbookの測定区間に従う。
- Secret、Credential、接続URL、Raw Log、個人情報はRunbookやEvidenceへ複写しない。結果、対象Release／Commit、時刻、検査項目、判定、停止理由と、[配布一式の照合](#配布一式の照合)に必要な識別情報とダイジェストだけを残す。
- 対象、Database状態、Schema互換性、承認、またはEvidence保存先が不明なら停止する。停止は安全な結果であり、推測で続行しない。
- この手順の証跡は、Release IDに紐づくAWOP Projectの承認済みRelease Evidence記録へ保存する。Restore演習では復旧Runbook所定の安全な項目も同じ記録へ転記する。正式な保存先が未設定ならCoordinatorが指定するまで実操作を開始しない。

## Release順

1. [Readiness Gate](#1-readiness-gate)で公開条件を確認する。
2. [Deploy](#2-deploy)で対象版を配布する。
3. [Post-deploy確認](#3-post-deploy確認)で稼働版と利用者導線を照合する。
4. 異常があれば[障害判断](#4-障害判断rollbackrestore)へ進む。
5. Demoを行う場合は[Demo準備](#5-demo初期化と疎通確認)へ進む。停止時は[代替説明](#6-live-demo停止時の説明)を使う。

## 1. Readiness Gate

本番公開または本番Release Readiness PASSを判断する場合、責任者は対象版の候補記録と受け入れの証跡を照合する。Candidateの記録、採用Commitとの一致、BuildとMigrationの識別情報が揃ったら、以下の条件をすべて確認する。 [要件19.5](../../requirements/11-release-plan.md#195-feature-freezeとrelease-readiness)

- Feature Freeze条件と20章の受け入れシナリオEvidenceが揃っている。
- Security、Project間分離、Task二重実行防止、停止前Execution拒否、Secret送信防止の検証が成功している。
- Runner配布入口と配布物の署名、notarization、checksum、対応環境が要件どおり確認されている。
- VPS、Domain、Backupの構成・価格・Data配置・保存時暗号化・TLS・非公開設定・最小権限・復元可能性を契約またはResource作成の直前に再確認している。B-07承認値と異なる場合は操作せずDecisionをOPENへ戻す。
- DB／Artifact Backupからの復旧、VPS再起動後の照合、Rollback条件、Migration状態が確認されている。
- Demoシナリオが同じ環境で3回連続成功し、初回利用とDemo復旧手順の別端末確認が完了している。
- Evidence保存先、Release ID、担当者と各操作の承認が明確である。

本番判定には実環境の証跡を使う。一つでも未確認または失敗なら本番公開を保留し、条件ごとの判定、残る確認、担当者を記録する。Demoは実環境のHealth、安全性、初期化、説明に必要な確認が揃った段階で実施する。

## 2. Deploy

### 対象と事前確認

環境別のDeploy手順は `awop-ops` で管理する。対象Release／Commit、component、承認済みの対象環境（Stagingまたは本番）、Workflow実行者、Evidence保存先を照合する。マージ通知の対象コミットを対象環境の配布元として照合する。GitHub上の操作は対象Repositoryと操作権限が別途承認された担当者が行う。

WebまたはControl PlaneのPRをマージすると、`develop` はStaging、`main` は本番のワークフローにマージコミットを通知する。本番のビルド・配布は `awop-ops` の `AWOP_PRODUCTION_DEPLOY_ENABLED` が `true` のときに実行する。事前のローカル検証は `awop-ops` のルートで行う。

```sh
npm run check:deployment
npm run test:deployment
```

本番相当の公開操作は、Stagingの結果だけで成功と判定しない。要件のReadiness Gateと承認を満たし、正式な本番手順と対象が別途確定している場合だけ、その手順へ進む。

### 配布一式の照合

配布担当と運用担当は、環境ごとに[書き込み権限表](../../detailed-design/infrastructure/README.md#webとcontrol-planeの配布権限)と下記の停止手順を確認する。CIと導入処理の実行主体、非担当からの書き込み拒否、検証記録の保護を確認し、判断者と未確認事項をRelease Evidenceに残す。担当者や検証記録の項目・保存先が未定、または保護を確認できない場合は、保護済みとせず配布を始めない。

配布用CIは、Stagingと本番、WebとControl Planeを分けて、次の各時点の値と判定をRelease Evidenceに記録する。同じ版でも別環境の記録は流用しない。

| 時点 | 照合する内容 |
| --- | --- |
| 検証時 | 環境、component、版（Release ID・Repository・full SHA）を承認対象と照合し、CI実行IDとともに記録する。成果物とサービス定義の全ファイルについて相対パス、ダイジェストの方式と値を記録し、検証に合格した一覧を照合の基準として固定する。 |
| 導入直前 | 導入先の環境、component、版、CI実行IDを検証記録と照合する。導入処理が使う実物からファイル一覧とダイジェストを取り直し、サービス定義を含めて基準と一致した場合だけ導入する。 |
| 導入後 | 実際の導入先の環境、component、版、導入に使ったCI実行IDを検証記録と照合する。導入先の成果物とサービス定義を読み戻し、ファイル一覧と再計算したダイジェストが基準と一致するまで有効化せず、導入完了と判定しない。 |

改変、過不足、不一致、記録の欠落、保護の中断があれば、その時点で導入・有効化と後続配布を止める。停止箇所と理由を記録し、部分適用の可能性があれば[障害判断](#4-障害判断rollbackrestore)に進む。配布担当と運用担当が権限と承認対象を再確認し、再試行は対象環境のCI検証からやり直す。失敗時の記録は上書きしない。

### 停止条件

- 静的検査またはDeploy fixture検証が失敗した。
- Artifactの対象component、Repository、branch、full SHAが承認対象と一致しない。
- Control Planeの事前／事後Migration status、起動、localまたはpublic Healthのいずれかが失敗した。
- Web DeployでControl Plane／Migrationへ、Control Plane DeployでWebへ意図しない影響が見つかった。
- 失敗後に対象Release、DB状態、部分適用の有無を判断できない。

失敗時は後続配布を止め、配布試行のMigration状態、稼働Release、Health、切戻しの有無を確認する。新規Executionと外部書込みを停止し、障害判断へ進む。

## 3. Post-deploy確認

Deploy手順に記載された対象ComponentのHealthとRelease情報を確認し、稼働Release ID／Commitを配布記録とDeploy manifestに照合する。Control PlaneではMigration statusと公開Healthを含める。Deploy成功だけではRelease Readiness PASSにしない。Applicationから利用する主要導線、Runner接続、必要なBrowser再認証や状態照合をReadiness条件に応じて確認し、結果をRelease Evidenceへ記録する。

異常、Migration不整合、Data不整合、または外部副作用が未確認の場合、新規Execution、Commit／Push／PR作成、Artifact登録、Migration追加適用を止める。異常を解消できるまで停止状態を保つ。

## 4. 障害判断、Rollback、Restore

障害時は新規Execution、外部書き込み、追加Migrationを止め、現行Schemaと対象Releaseを読み取り専用で確認する。復旧方法は判断Runbookに従い、選んだ分岐と理由、Migrationの版、再開条件を記録する。 [Rollback / Recovery判断Runbook](../recovery/rollback-recovery-decision.md)

Backupからの復元を選んだら、復旧手順のStep 1から進み、全再開条件を確認する。Migrationの詳細調査は専用手順に従う。 [Backup復旧](../backup/control-plane-recovery.md) [Migration・制約・復旧手順](../recovery/migration-recovery.md)

## 5. Demo初期化と疎通確認

### ローカルDemo Project

[Demo Projectの再生成](../../development/testing/demo-project-reset.md)に従い、選択したControl Plane Release Candidateに含まれる作成コマンドを確認する。専用ローカルDBで `awop-db create-demo-project-local` を使う。コマンドの収録と専用DBを確認できなければ、Demo準備未完了として記録する。固定Sourceは別Repositoryの `awop-work/awop-demo` で管理する。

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

2026年10月時点の記録。手順の読み取り確認とローカル演習は完了し、Stagingと別端末での再現、初期解析を含む実Demo、全工程の所要時間はこの時点では未確認だった。10月9日の初回Demoに限り、実Backupの取得・復元演習は終了後に延期した。

### ローカルで確認した演習（2026-10-01）

| 演習 | 入力と実行範囲 | 結果 | 所要時間 |
| --- | --- | --- | --- |
| Application Rollback | 既存Deploy ScriptのローカルHost Fixture。現Schemaが互換な直前の成功Releaseへ戻し、Health・Schemaを照合 | 対象Case成功。不明Schemaでの拒否を含む判断Case 4件も成功。VPS・実サービスには接続しない | 成功経路Caseは約4.05秒。Stagingの復旧時間ではない |
| Demo Project作成1回目 | 受入済みControl Plane PR #119の`e672b13c`を一時Export・Compileし、既存Demo作成CLIを合成Ownerだけの使い捨てPostgreSQLで実行 | 新規Project、DEMO、管理者Membership、Map v0、自動化3項目ON | 約0.99秒。Migration・Compile時間を含まない |
| Demo Project作成2回目 | 同じSource・Owner・使い捨てDBで新規Projectを追加 | 前回と別Project。合計Project 2、DEMO設定一致2、Map v0 2、Membership 2、Task 0 | 約0.29秒。Migration・Compile時間を含まない |

作成CLIの前に既存Userとcurrent Restore Generationが必要。今回のOwnerは演習専用の合成Userを準備し、Migrationは空の使い捨てDBだけへ適用した。実利用者のDB・認証・Stagingは使っていない。固定SourceのCompile後に同じCLI entrypointを直接実行し、共有node_modulesのPrisma再生成は行っていない。標準npm Commandによる環境セットアップ全体の再現、通常Runnerの初期解析、Request→DONE、別端末の実演習は未確認である。
