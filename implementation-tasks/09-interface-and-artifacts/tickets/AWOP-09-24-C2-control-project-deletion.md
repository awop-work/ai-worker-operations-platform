# AWOP-09-24-C2: AWOP内Project削除API

- 状態：DONE
- 優先度：P1
- 見積もり：4人日
- 親：AWOP-09-24
- 所有Repository：awop-control-plane
- 依存：AWOP-09-24-C0
- 対応要件：requirements/02-project-access.md §4.6

## 目的

管理者が確認したProjectのAWOP関連Dataと保存ファイルだけを実際に削除する。

## Write Scope

- `src/app/api/projects/[projectId]/`（Project削除と名前／Versionの取得境界のみ）
- `src/control-server/project-access/`
- `src/control-server/persistence/`（Project削除と関連Data／ファイルの所有範囲検査のみ）
- `src/auth/server-runtime-owner.ts`
- `src/auth/server-production-runtime.ts`
- `prisma/schema.prisma`
- `prisma/migrations/`（削除の整合・復旧に必要な場合のみ）
- `tests/integration/awop-09-23-project-deletion/`
- `tests/unit/awop-09-23-project-deletion/`
- `tests/unit/awop-09-23-project-deletion.test.ts`（同機能の局所Test）

## 受け入れ条件

- [x] Browser認証、現在の管理者権限、CSRF、Project名完全一致、現在VersionをServerで検査する
- [x] 実行中Task／保持中Claim・Lease・Change Reservation／未完了Git操作があれば部分削除なしで拒否する
- [x] Project所有の関連DB DataとAWOP保存ファイルを参照制約と整合する順序で削除する
- [x] 未完了／失敗を成功と返さず、重複要求・同時更新・ファイル失敗に安全な結果と復旧を持つ
- [x] GitHub Repository・Branch・PR、実Repository・Local Worktree、他Project、Userアカウントを維持する
- [x] 削除後にProject一覧とProject Scope操作から対象が使えないことを確認する
- [x] 専用awop_testと専用Storage fixtureで認可・競合・中断・境界を確認する

## 対象外

外部Git変更、自動Task Cancel、新しいArchive／復元UI、一般的なRetention方針の変更。既存Backupは遡及変更しない。

## 実装メモ

Client指定のファイルPathを使わず、Project所有MetadataからStorage対象を決める。DBとStorage間の失敗を正常完了と扱わない最小復旧方式をOwnerが示しCoordinatorが確認する。C14共有Scopeが解放されるまで同一Control Plane Snapshotを変更しない。

## 改番履歴

利用者指定によりAWOP-09-23からAWOP-09-24へ改番。旧番号のWorker attempt／Report／Summaryは監査記録として保持し、同じ成果を引き継ぐ。既存Group Branch・Test Path・ローカル配布実体の名称は履歴として維持する。


## READYとCoordinator Handoff

C0契約とC1を受入済み。C1の実DB4/4成功、共有Scopeを解放。C0永続tarballのchecksum確認済み。Host標準実行先を使いC1と既存09-21／22差分を保護する。Project名／Version取得と削除APIのMethod／PathをC3へ渡す。AWOP内DB／保存ファイルだけを対象とし、GitHub／実Repository／Worktreeを変更しない。実行中Task等の拒否、Server名前照合、失敗時の最小復旧を既存要件範囲で完成させる。専用DB／Storage fixtureの実行入口をReportへ示す。全体stage／Commit／Branch切替や無関係migration整理はしない。C0 artifactをローカル検証に使い絶対Path／file依存をCommitしない。


## Coordinator Review（attempt 01）

9 Pathを確認しpartialで回収。正式API GET／DELETE /api/projects/:projectId、認可／名前／Version／busy検査、Metadata起点のArtifact削除と補償を確認。専用awop_test固有schema＋Storage fixtureをHostで実行し4件すべてFAIL（skip 0）。削除成功を期待する部分がREMOVAL_INCOMPLETE、同時要求は成功0件。Reportの監査制約だけに原因を限定せず、実DBで使う全DELETE対象table／FK順序／型／未完了操作をまとめて点検し、秘密値を含まない有限stage／Prisma codeでFailureを区別できる局所Test入口を示す。全体1504件の反復は不要。

利用者はProject関連Data全体の復元不可削除を承認済み。requirements02 §4.6が削除範囲を定め、requirements09／13はArtifact lifecycle Auditを「Project存続中に自動削除しない」と定める。監査記録のあるProjectを恒久的に拒否する新要件は追加しない。通常更新／削除／truncateのappend-only保護を維持し、管理者認可・Project完全削除の専用境界だけで対象Projectの監査Dataも削除する方式を必要なMigrationで設計・実装する。広域trigger無効化や全Project監査削除をしない。仕様上の別対象や新しい保持UIを増やさない。

DB transactionとStorageの間の中断時にin-memory backupsだけで完了扱いにしない。既存Artifact cleanup／復旧Dataを活用する最小の永続復旧を整え、Storage失敗・DB rollback・プロセス中断・他Project維持を確認する。C1成果を保護しSchema／Migration既存差分を消さない。C3にはGET／DELETEと正式Snapshot／結果の接続形状を渡せるためWebは並行接続する。


## Coordinator Host実行（attempt 02）

12 Pathを確認しpartialで回収。Recovery lease／Artifact復旧marker／監査消去Migration追加を確認。専用awop_test固有schemaで4件実行、4 FAIL、skip 0。成功要求は依然REMOVAL_INCOMPLETE、同時要求の成功0件。SQL参照table名は現Prisma mappingと一致するが、catchが失敗stage／DB codeを消しており原因未確定。

次回はReportだけの往復を止め、このCoordinatorで既に許可済みのHost実行入口 Coordinator指定のローカル引渡し先 をNode24でControl Plane worktreeから実行し、同じ専用schema／Storage fixtureで原因特定・修正・再実行まで進めてよい。ScriptはDB秘密値をメモリ内だけで注入しloopback awop_testを検査する。Scriptや秘密値をReport／Commitへコピーせず、dev／public schemaをresetしない。Sandboxで接続拒否なら既存許可範囲のescalationを使う。全体Test1504件を再実行せず対象4件と変更境界だけを検証する。Prisma code／有限失敗stageは秘密値なしで記録する。

監査消去関数は任意target_schemaを受けており、custom GUCとfunction owner一致だけでは、同じDB principalがset_configを直接設定して通常DELETEすることを識別できない。Project deletion recoveryの対象／operation／DELETING state／名前Version／現在管理者の認可と消去を専用transaction境界へ結び付け、他Project／未準備Projectの監査を直接消せないことを実DBで確認する。通常UPDATE／DELETE／TRUNCATEのappend-only保護維持を具体的Testで示す。広域trigger無効化を使わない。現C1／C3と無関係migrationを保護し、削除成功・補償・再試行・中断・raceを一括で確認する。


## Coordinator原因特定（attempt 03）

12 Pathを確認しpartialで回収。Hostのdocker稼働確認で専用PostgreSQLは稼働中、接続不可は外部前提Blockerとしない。秘密値を出さない一時Prisma診断で対象4件を実行し全件FAILを再現。通常Audit DELETE拒否のSQLSTATE 55000は否定系の期待動作。削除本体の共通失敗はtask_group_assignments DELETE、Prisma P2010／SQLSTATE 42P01（table不存在）。Migration23は当該tableをDROP済みで、基準Migration1のtable一覧だけから削除順を作ったことが原因。並行試行の40001はSerializable競合として区別する。

次回はMigration chain適用後の現Schemaに合わせ、task_group_assignments等の廃止済み参照を全件まとめて除去する。不存在tableを握り潰す互換分岐／CREATEし直す処理を足さず、正式な現行tableだけを削除する。Workerが許可済みDB入口で原因特定から修正後4件成功（skip 0）まで進める。必要なら秘密値なしの診断入口 Coordinator指定のローカル引渡し先 をNode24で使用できる。診断はSQLSTATE／table名だけでRaw SQL引数や秘密値を出さない。既存Audit保護否定系・復旧・中断・raceを含め、成功まで局所検証を完走する。
## Coordinator実DB確認（attempt 04）

12 Pathを確認しpartialでcollect。廃止済み5テーブル参照の削除を確認。許可済みHost診断入口をNode24で実行し、対象AWOP Data／保存本体削除・実行中拒否・保存削除失敗時の復元と再試行は3件成功。残る同時削除TestはACCEPTEDが1件であるassertを通過し、敗者の理由分類assertで失敗（3 pass／1 fail／0 skip）。診断はprojectsの$queryRawがPrisma P2010、SQLSTATE 40001。現在のcatchはP2034のみRETRY_REQUIREDへ変換するため、raw SQLのSerializable競合をREMOVAL_INCOMPLETEへ誤分類している。

次attemptはPrismaのtyped error metadataを安全に判定し、同じSerializable競合を正式RETRY_REQUIREDへ分類する。Error.message文字列や広範囲の例外握り潰しに頼らず、既存の有限判定へまとめる。敗者が勝者のRecoveryをFAILEDへ変えないこと、Artifact補償・通常失敗分類を保つことを確認し、同じHost入口で4件成功／0 skipまで修正・実行を完了する。テストの期待値をREMOVAL_INCOMPLETEへ緩めない。DBはHostで稼働・実行済み、sandbox接続失敗は同じ許可範囲でescalationし、DB未配置で再提出しない。前回の成功済み全体型検査・Testを反復せず修正境界と必須DB4件を確認する。

## Coordinator受入（attempt 05）

実差分とACを確認。Prisma P2010のSQLSTATE 40001／40P01だけを既存P2034と同じ再試行結果へ統一し、通常のSQL失敗は成功・競合扱いにしない。operation ID限定のRecovery更新とArtifact補償を維持。Workerの専用DB4/4、unit7/7、型検査・対象Lint・schema・compile・diff check成功を確認。直前のCoordinator Hostは正常削除・実行中拒否・復旧3件成功と同時削除の成功1件を確認済みで、残る敗者分類の修正と回帰ケースが今回成功。通常監査保護、対象Projectだけの消去、他Project／User／実Repository不変を既存Testと境界から確認。最終13 PathをGroupへ保全する。
