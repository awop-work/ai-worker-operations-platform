# AWOP-11-03: Release Runbook一式

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：Release Readiness
- 依存：AWOP-10-09

## 第1フェーズの終了（2026-12-14）

第1リリース向けの運用手順書は既存の記録で作業を終了した。実Stagingや別端末での未確認項目はそのまま残す。

## 先行着手範囲（2026-09-28）

AWOP-10-09は未完了。既存のDeploy、Rollback／Recovery判断、Backup Restore、Demo再生成の文書化済み手順を入力として、Release順に参照するRunbook草案だけを先行作成する。技術手順の正しさ、実測所要時間、別担当者による再現、実環境でのRollback／Demo初期化演習は依存先の受入後に検証し、未確認の項目を完了扱いにしない。

- 実行先Repository：spec
- 読み取り参照：`deployment/staging/README.md`、`docs/dev/rollback-recovery-decision.md`、`docs/dev/control-plane-recovery.md`、`docs/dev/migration-recovery.md`、`demo/awop-demo/README.md`（存在する場合）
- 対象外：既存技術Runbookと他Ticketの差分の編集、実Staging操作、GitHub操作、秘密値・Raw Logの記載

## Write Scope

- `operations/deployment/release-operations.md`

## 継続割当（2026-10-01）

Group：`awop-release-demo-20261001`、仕様Branch：`coordination/awop-release-demo-20261001`、Base：`aa85d7dd`、統合先：`main`、担当：割当Worker。Execution Repository：`spec`、Environment Profile：`none`。AWOP-11-05とはWrite Scopeが非重複。

今回の目的は、別担当WorkerがRunbookを入口から読み、実在するCommand・前提・参照だけで手順を追えるか確認し、Scope内の不備を修正すること。利用者が延期した実Backup／復元演習を初回Demoの停止条件へ戻さない。現在の開発Command、Demo再生成手順、Rollbackの既存受入Evidenceと照合し、デモ当日に必要な確認と10月9日後の運用演習を明確にする。旧spec `demo/`、存在しないCommand、所有Repositoryの混同、初回Demoにも本番Readinessを一律要求する矛盾があれば修正する。

既存のRunbook、Makefile、各所有Repositoryのpackage.json／README、正式Ticketを読み取って照合する。Commandのdry-runや参照確認は行えるが、Credentialを使う実起動、DB変更、サービス操作、GitHub／SSH／外部接続は行わない。新しいTestやTooling、疑似演習、未測定の所要時間を追加しない。別担当の読み取り確認と実操作による再現を区別し、今回確認できた条件だけをReportへ返す。正式Ticket／Summaryの更新はCoordinatorが行う。

## Coordinator回収（2026-09-28、attempt 1）

`docs/dev/release-operations.md`の草案を回収した。Release順の入口、既存Deploy／Rollback／Restore手順への参照、Demo初期化と停止時説明、破壊的操作の停止条件、所要時間の未計測表示、Secret非記録を確認した。相対参照先と空白差分を確認済み。AWOP-10-09の受入、別担当者による再現、Rollbackと実Demo初期化演習、所要時間実測は未確認であり、`IN_PROGRESS`を維持する。

## 目的

運用者が公開、Rollback、Demo初期化、障害説明を迷わず実行できるようにする。

## 対象

- [ ] Deploy、Rollback、Restoreの技術手順をRelease順へまとめる
- [ ] Demo初期化、疎通確認、停止時の代替説明を記載する
- [ ] 各手順へ判断条件、所要時間、Evidence保存先を付ける

## 対象外

- 技術手順の再実装
- 未承認の外部操作

## 受け入れ条件

- [ ] 別担当者がRunbookだけで各操作を完了できる
- [x] 破壊的操作に対象と事前確認が明記されている
- [x] SecretをRunbookへ記載しない

## 検証

- [x] 別担当者による手順確認
- [ ] RollbackとDemo初期化の演習
- [ ] 所要時間の記録

進捗内訳：ローカルHost FixtureのRollback、使い捨てPostgreSQLでのDemo Project新規作成2回、各局所操作の所要時間は確認済み。実Staging／別端末での演習と全工程の時間は未確認であり、上記の全体チェックは未完了のままとする。

## 実装メモ

既存のDeploy、Backup、Rollback手順を一つのRunbookから参照する。別の運用Orchestratorは導入しない。

## 2026-09-30 手順書整理

旧仕様Repositoryの`demo/`は削除済み。Runbookは受入済みAWOP-11-02-R2の`docs/dev/demo-project-reset.md`へ参照を更新し、専用ローカルDBに新規DEMO Projectを作る手順に揃えた。運用担当が初回Demoの受入から外した実Backup取得・復元演習は10月9日後に行う。草案の作成と参照更新だけでは本TicketをDONEにせず、未完了の再現確認を保持する。

## Coordinator回収（2026-10-01、attempt 2）

別担当WorkerがRunbookを読み取りで確認し、Demo判定と本番公開Readinessの矛盾を修正した。延期された実Backup／復元だけで10月9日のDemoを止めず、安全性・Health・Demo初期化の必要条件は維持した。採用Releaseのpackage.jsonでDemo作成Commandを確認する条件も加えた。Coordinatorが5箇所の文書差分、Commandの所有Repository、相対参照と差分検査を確認して回収した。別担当による手順の読み取り確認は完了だが、各実操作の再現・演習・所要時間実測とは区別する。これらの未実施を成功へ変更せず、Ticketは`IN_PROGRESS`を維持する。

## Coordinatorローカル演習（2026-10-01）

新しいTestは作らず、既存のRollback成功Caseを1件、不明Schema拒否等の判断Caseを4件だけ実行した。いずれもpass、fail 0、skip 0。成功Caseは約4.05秒。合成Host上のApplication切替とHealth／Schema再確認を確認し、実VPSの復旧時間とは扱わない。

Demo作成は受入済みControl Plane `e672b13c`の一時ExportをCompileし、空の使い捨てPostgreSQL `awop_demo`に同CommitのMigrationを適用、合成Ownerを作成した。既存Demo作成CLIを2回実行し、exit 0、新規Project ID返却、約0.988秒／0.292秒を確認。DB集計はProject 2、DEMOかつ自動化3項目ON 2、Map v0 2、Membership 2、Project Role 6、Task 0。共有Prisma Clientは再生成せず、製品Source・lockfile・既存DB・Stagingは変更しない。標準npmセットアップ全体、初期解析、実Demo三回は別の未確認項目とする。今回だけのContainerとSource Copyは演習後に削除する。

今回の使い捨てDB Container／Volumeと一時Source Copyは削除済み。後続Ticketへ渡すArtifactは生成していない。

## 継続割当（2026-10-03）

Group：`awop-release-readiness-20261003`、Group Branch：`coordination/awop-10-32-runtime-audit-20261002`、Base：`2f9676caea05da37a86fd8d77de683d1321824dc`、統合先：`main`、担当：割当Worker。Execution Repository：`spec`、Environment Profile：`none`。現在の非main作業Branchで既存差分を保持し、本TicketのWrite Scopeだけを変更する。

最新の採用SourceはAWOP-11-01の2026-10-03割当に記載した4 Runtime Commitとする。Control Plane／Webのdevelopを含む。既存の完了Ticketと受入済みCommandを入力としてRunbookのCandidate選定、所有Repository、実行前確認を照合し、必要な文書修正を行う。並行作成中の`docs/dev/release-candidate.md`を編集せず、同文書への参照とCandidate不一致時の停止条件を準備する。候補文書の完成待ちだけで読み取り確認を止めない。

以前のmainにCommandが無かったという履歴から、利用者が完了確認したTicketを再び未完了と判定しない。採用Commitのpackage.jsonでCommandの有無を確認する。既存の局所Rollback／Demo作成試験、別担当の読み取り確認を同じ入力で繰り返さず、今回変わるCandidateの入口と未確認工程に集中する。

実Staging・別端末の操作、DB変更、サービス操作、GitHub／SSH／外部接続、署名・公証、Commit／Push／Mergeは今回の範囲外。実Backup／復元は10月9日後の延期を維持する。未実施の再現・初期解析・所要時間を成功にせず、今回の文書確認と残る実操作を分けて`partial`で返す。新しいTest／Toolingは追加せず、正式Ticket／SummaryはCoordinatorが更新する。

## Coordinator回収（2026-10-03）

現在のRuntimeでattempt 1のpartial Reportを回収した（旧Sessionのattempt番号とは区別する）。Scope内のRunbook差分、4 Runtimeの指定Commit、中央のDeploy Command、採用Control Planeの`demo:project:create`を照合し、空白差分を確認した。Candidate参照、対象Commitとの一致、情報不足時の停止条件、実操作の未確認表示を確認。並行作成中のCandidate記録との最終照合と、実Staging／別端末での再現・初期解析・全工程の所要時間は残るため、IN_PROGRESSを維持する。
