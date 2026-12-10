# AWOP-13-07 品質・復旧・保持決定表

この文書は、Verifier、Evaluator、監査、容量、Backup・復旧、保持・削除・暗号化を、後続Ticketが同じ測定とRelease判定へ到達するための決定表として整理する。正本は`requirements/04-workflow.md`、`requirements/09-interface-and-artifacts.md`、`requirements/10-deployment-and-quality.md`、`requirements/11-release-plan.md`、`requirements/12-acceptance-scenarios.md`、`requirements/13-decisions.md`である。

ここで定めるのは測定入口、安全側の合否、Evidenceの要件、未承認値のGateであり、本番の監視、Backup、保持処理、暗号化処理を実装しない。B-01〜B-07は`APPROVED`、B-08は`OPEN`である。B-03〜B-07は承認済み値を測定条件へ反映し、候補、現行初期値、実測値、B-08の未承認条件を承認済みの決定値として扱わない。

## 1. 共通の評価契約

### 1.1 判定結果

| 結果 | 意味 | 次の状態・操作 | Releaseへの影響 |
| --- | --- | --- | --- |
| `PASS` | 承認済み条件を、同じ対象識別子とVersionのEvidenceで満たした | 後続工程へ渡す | 対応Gateを通過可能 |
| `FAIL` | 測定結果が承認済み条件を満たさない、または機械検査が失敗した | Supervisorへ戻し、修正またはScope変更を判断する | Gateを通過させない |
| `BLOCKED_UNAPPROVED` | 閾値、保持期間、削除方式、暗号化方式、Backup先などの決定が未承認 | Human Gateまたは決定責任者の承認を待つ | Gateを通過させない |
| `BLOCKED_UNMEASURED` | 測定計画、実測値、再現条件、復旧確認のいずれかがない | 測定とEvidence作成を行う | Gateを通過させない |
| `INCONCLUSIVE` | 測定結果が再現しない、対象Versionが一致しない、または矛盾がある | 対象をWAITINGにし、再測定または人の判断へ送る | Gateを通過させない |
| `RECHECK_REQUIRED` | 検証後にCode、Task Contract、Verified Impact、Map、Remoteのいずれかが変わった | VerifierとEvaluatorを同じ対象へ再実行する | 旧`PASS`を再利用しない |

`PASS`は「条件が決まっている」ことと「測定が完了している」ことの両方を必要とする。未承認値を都合のよい初期値で置き換えたり、未測定を成功扱いしたり、Release日程を理由に合否条件を緩めたりしない。

### 1.2 検証Evidenceの共通項目

各測定、判定、復旧試験、監査確認は、少なくとも次を構造化して保存する。項目名は論理項目であり、後続APIのSchemaを先行して固定しない。

- Test Planと検証記録のVersion、基準Commit、Task Contract Version、検証対象の内容識別子、Verified Impact Version。
- Repository、基準Branch、Map Version、Task・Execution・Runnerの参照、Backup試験なら復元世代。
- 実行環境の識別、設定された同時実行数・Queue上限・データ量、測定開始・終了時刻、測定値と単位。
- 比較した承認済み条件または決定待ち項目、判定結果、判定者の役割、判定日時、失敗理由と解除手順。
- 使用したSynthetic Fixture、構造化した結果、再現手順。Secret、Credential、Token、完全Diff、Raw Log、未加工Session出力、利用者Dataは含めない。

検証対象、Task Contract、Verified Impact、Worktree、Commit、Remote、Baseline Mapのいずれかが変わった場合は、旧Evidenceを現行の合格根拠にせず、同じ検証境界から再実行する。

## 2. VerifierとEvaluator

| 対象 | 測定・確認方法 | 合格 (`PASS`) | 不合格・未定義時 | 決定者・Gate |
| --- | --- | --- | --- | --- |
| 機械検証 | Task Contractが要求するLint、Typecheck、Test、Build、必要なEnd-to-Endを、基準Commitと固定した環境で実行し、終了理由と結果を記録する | 必須項目がすべて成功し、対象識別子とEvidenceのVersionが一致する | 一つでも失敗、異常終了、対象不一致なら`FAIL`。実行項目や合否条件が未承認なら`BLOCKED_UNAPPROVED` | Verifier。必要なTest範囲はSupervisorがTask Contractで確定 |
| Timeout・異常終了 | 開始時刻、終了時刻、process終了理由、Checkpoint、未完了Command、Result未確認を記録し、承認済みTimeoutと再試行上限へ比較する | 承認済みTimeout内に正常終了し、結果を照合できる | Timeoutまたは異常終了はProcessを停止してWAITINGへ送る。再試行上限が未承認なら自動再試行を増やさず`BLOCKED_UNAPPROVED`、上限到達後はSupervisorへ戻す | Verifierが事実を記録し、Supervisorが再計画。未承認の回数・間隔・最終文言を推測しない |
| Task Contract適合 | Goal、受け入れ条件、明示的除外範囲、Task Impact、依存、Repository境界をEvidenceと照合する | 変更とEvidenceが契約範囲内で、受け入れ条件を全件確認できる | 範囲外変更、必要Evidence不足、承認前の仕様混入は`FAIL`または`BLOCKED_UNAPPROVED`。未承認範囲を黙って受け入れない | Evaluator。契約変更はHuman Gateと再承認へ送る |
| 品質・不要変更 | 変更理由、変更対象、不要な新依存、削除対象、Security境界、既存Workflowとの整合をReviewし、理由をEvidenceへ記録する | 変更理由がTask Contractと一致し、不要変更、権限越境、未許可外部通信がない | 不要変更、不要な秘密情報、未登録Repository、未許可通信、矛盾する仕様は`FAIL`または`INCONCLUSIVE` | Evaluator。Project全体へ影響する場合はProject Adminへエスカレーション |
| 検証SnapshotとFinalizer | Verifier・Evaluatorの結果、Commit対象、Remote統合内容、Verified Impact、Baseline Map更新対象を識別子とVersionで比較する | すべて同一内容で、Finalizer操作とAuditが完了している | 差分、Remote更新、認証エラー、結果通知欠落、Map不一致は外部書込みを止め`RECHECK_REQUIRED`またはWAITING | Run ControllerがDONE条件を検査し、旧`PASS`を再利用しない |
| DemoとRelease前回帰 | AC-02の同じDemoシナリオを同じRelease Candidate、同じ測定条件で要求回数実行し、毎回のEvidenceを保存する | 要件に定めた3回連続成功を確認し、重大障害がない | 1回でも失敗、環境差、Evidence欠落なら`FAIL`または`BLOCKED_UNMEASURED`。日程を理由に回数を減らさない | Verifier、Evaluator、Release Readiness責任者 |

Verifierは機械的な結果を変更理由で合格へ補正せず、EvaluatorはTest未実行を要求適合として扱わない。いずれかが不合格または未確定なら、TaskはREVIEWからDONEへ進めない。

## 3. Audit Event

### 3.1 共通項目と不変条件

| 項目 | 記録内容 | 合格条件 | 失敗時の扱い |
| --- | --- | --- | --- |
| 識別と時刻 | 一意な`eventId`、Event種別、発生時刻、送信元、関連`operationId` | 同じEvent ID・同じ入力の再送は保存済み結果を返し、異なる入力は拒否する | 二重副作用を起こさず、矛盾を監査へ記録して再確認 |
| Scopeと主体 | Project、UserまたはRunnerの非秘密参照、操作主体の種別、対象Resourceの種別と参照 | Project境界、主体、対象、現在権限を検査できる | 未参加Project、主体不明、Scope矛盾は拒否し、存在を推測できる情報を返さない |
| 状態と結果 | 変更前後の状態、結果、理由Code、解除者の役割、関連Task・Execution・Lease・Map・復元世代 | 状態遷移と停止理由を再現でき、古いVersionから更新できない | 状態を推測して補正せずWAITINGまたは拒否 |
| 内容同一性 | Task Contract Version、Map Version、検証対象識別子、ArtifactまたはResultの参照・Fingerprint | 後続工程が同じ内容を参照し、旧世代を拒否できる | Snapshot不一致として外部書込みとDONE判定を止める |
| Data境界 | Secret、Credential、Token、完全Diff、Raw Log、未加工Session、不要なProject Dataを含めない | 構造化した結果と必要な参照だけを保存する | 送信前にLocal Runnerで隔離し、Control Serverへ保存しない |
| 追記と削除 | Audit Eventは追記型で、削除・失効・保持期限処理も別Eventで追跡する | 操作者、日時、理由、対象、結果が後から確認できる。Artifact lifecycle AuditはProject存続中に自動削除しない | 監査記録を先に削除して処理を隠す操作を拒否する。添付本体の削除はB-04の予定化、解除、成功、失敗、再試行を別Eventへ追記する |

### 3.2 閲覧権限と対象Event

| 閲覧者 | 許可する範囲 | 禁止する範囲 | 判定 |
| --- | --- | --- | --- |
| Project Admin | 自分が参加するProjectのTask、権限、Runner、外部操作、Artifact、復旧、Cancelに関するAudit Event | 他Project、Credential、Token、Secret候補、Raw Log | Project Scopeと最新Roleを毎回検査 |
| Member、Viewer、Runner Owner | 自分が権限を持つTaskまたは自分のRunnerについて、Dashboardの状態・結果・必要な解除手順を参照 | 任意のAudit検索、他UserのCredential・Provider情報、他ProjectのEvent | 詳細Auditの閲覧可否が明示されていない場合は拒否し、必要な状態表示だけを返す |
| 非参加者または失効主体 | なし | Eventの存在、Project名、User・Runner情報を含むResponse | 未参加Projectと同じ拒否境界 |

Security担当と運用担当はReview・決定の役割であり、新しいProject Roleをこの表から追加しない。別途承認された運用アクセスがない限り、Project参加者の権限を越えてAudit Eventを閲覧しない。

次のEventは、成功・失敗・拒否・失効を含め、対象、主体、時刻、理由、結果を監査する。

- Task Contract、Task、Task Group、Claim、Lease、Change Reservation、Execution、Workerの作成・受領・解放・開始・停止・失敗・再開。
- Human Gate、Approval、Conflict Review、Mapの作成・編集・確定・Version更新、Verifier・Evaluator・Finalizerの結果。
- Invite、Role、Permission、AI Provider・Adapter許可、Runner登録・Credential失効、Repository由来Commandの外部通信許可。
- Secret検査の拒否・隔離・再送、Artifactの作成・変更・削除、添付本体の`PENDING_DELETION`予定化・解除・削除成功・`DELETE_FAILED`・翌日再試行、Commit・Push・PR、Cancel、Runner喪失、Backup復元。

## 4. 容量と応答条件

### 4.1 測定表

| 対象 | 測定方法 | 合格 (`PASS`) | 不合格・未承認時 | 決定者 |
| --- | --- | --- | --- | --- |
| 同時利用とWorkflow操作 | Release Candidate相当の環境で、承認済みの同時利用・Request・承認・受領・WAITING・再開・Cancelの組合せを測定し、処理時間、失敗率、Queue滞留、DB負荷を記録する | 承認済み容量Profileの同時利用条件、応答条件、失敗率、Queue滞留条件をすべて満たす | Profileまたは測定がなければ`BLOCKED_UNAPPROVED`または`BLOCKED_UNMEASURED`。飽和・越境・二重処理は`FAIL` | Product責任者、運用担当、Verifier |
| Runner実行枠 | RunnerごとのHeavy Execution、軽量処理、WAITING時の枠解放、再接続時の枠をSynthetic Taskで測定する | Heavy Execution上限を越えず、WAITING・Secret ScannerがAI Worker枠を奪わず、停止後に枠が解放される | 枠不足、停止不能、Queueの優先順位不一致は`FAIL`。新しい上限を推測しない | Local Runner実装担当、運用担当 |
| Secret Scanner Queue | 同一Runnerで複数のSynthetic Artifactを投入し、AI Worker枠と分離されたQueue、設定済み並列数、同じDataの順序処理、隔離結果を測定する | 設定値の範囲内で並列検査し、検査失敗・Secret候補は送信せず、必要工程だけを止める | Queue上限未設定、未検査送信、Worker枠の消費、隔離漏れは`FAIL`。設定値未測定は`BLOCKED_UNMEASURED` | Local Runner実装担当、Security担当 |
| Map・Code Graph | 代表的なRepository規模と増分更新をSynthetic Fixtureで測定し、解析時間、Map Version、増分範囲、Queueへの影響を記録する | 承認済み容量Profile内で解析が完了し、Draftと確定Mapを混同せず、Task受領の整合性を保つ | Profile未承認、解析不能、Version不一致は`BLOCKED_UNAPPROVED`または`FAIL`。固定の解析Coverage率を推測しない | Supervisor、Verifier、運用担当 |
| Artifact・DB・Volume | 構造化Artifact、確認済み添付、Audit、RequestをSynthetic Fixtureで増加させ、Project 1 GiB、添付1件25 MiB、構造化Artifact1件1 MiBの容量、書込み失敗、参照、Backup対象を測定する | B-04承認済み容量上限、応答条件、Backup条件、削除・保持・暗号化条件を満たし、SecretとRaw Dataの境界が守られる | 測定不足、上限到達時の自動削除、未検査保存、削除記録欠落、暗号化または鍵管理の逸脱はReleaseを止める。候補VPSの容量だけで合格としない | 運用担当、Security担当、Product責任者 |
| 内部API応答 | BrowserとRunnerの主要操作を、同じ入力、再送、拒否、復元世代不一致を含むTest Planで測定する | 承認済み応答条件、エラー率、再送の一度性、Project分離を満たす | 応答条件未承認、タイムアウト、重複副作用、越境は`BLOCKED_UNAPPROVED`または`FAIL` | Verifier、Evaluator、Security担当 |

### 4.2 容量Profileの必須項目

容量を合否判定へ使う前に、環境、同時利用条件、Request・Task・Artifact・Mapのデータ量、Runner台数、Queue設定、測定時間帯、集計方法、承認済み閾値、異常時の停止条件を一つのVersionへ固定する。B-04で承認されたArtifact容量はProject合計1 GiB、User確認済み添付1件25 MiB、構造化Artifact1件1 MiBとして入力へ含める。B-07で承認した2 GB初期構成は測定環境の条件として扱うが、その構成だけで容量閾値やRelease保証を満たしたとはみなさない。2 GB不合格時はB-04のQuotaを変えず、B-07で定めた4 GB構成へ再検証する。

容量不足が判明した場合、処理を黙って遅延許容へ変更せず、Scope変更、環境変更、Release延期のいずれかを決定者へ送る。Project分離、権限、二重実行防止、Secret送信防止を容量不足の代替条件にしない。

## 5. Backupと復旧

### 5.1 復旧条件の測定表

| 条件 | 測定方法 | 合格 (`PASS`) | 不合格・未承認時 | 決定者 |
| --- | --- | --- | --- | --- |
| Backup頻度とRPO | SyntheticなDB・Artifact・Auditの整合点を記録し、12時間ごとの実行予定、成功時刻、失敗、欠落世代を記録する。RPOはB-04 Revision 2の最大12時間と照合する | DBとArtifactが同じ整合点で12時間ごとに成功し、B-04 Revision 2の直近5回の成功世代を保持し、RPO最大12時間を満たす | 12時間cadence、5成功世代、RPO測定、測定条件のいずれかが不成立なら`BLOCKED_UNMEASURED` | 運用担当、Security担当、Product責任者 |
| DBとArtifactの整合点 | 同じSynthetic FixtureのDB参照、Artifact Metadata、確認済み内容、Audit参照を一つの整合点からBackupし、隔離環境へ復元して参照関係を照合する。削除済みArtifactの削除記録も同じ世代へ含める | 欠落、重複、別Project混入がなく、構造化Artifactと必要な添付を参照でき、復元前に削除記録を再適用できる | 一部だけ復元、参照不一致、削除記録欠落、未確認の外部書込みがあれば`FAIL`。本番へ切り替えない | 運用担当、Verifier、Security担当 |
| RTO | 運用担当が障害復旧を開始して最初の安全化操作へ着手した時刻を`recovery_started_at`として開始し、DB復元、Artifact復元、Restore Generation更新、Application／Migration確認、Browser再ログイン、Runner再認証、Checkpoint／Worktree／Local Git／Remote照合を記録する。全再開Gateを満たし新しいExecutionを許可できる時刻を`resume_ready_at`とする | 承認済みRTO以内に`resume_ready_at`まで到達する。Process起動やHealth成功だけを終了点にしない | RTO未承認、測定欠落、照合前の実行許可は`BLOCKED_UNAPPROVED`または`FAIL` | 運用担当、Product責任者 |
| 復元世代と旧実行拒否 | 復元ごとに復元世代を更新し、旧世代のSession、Credential、Command、Result、Event、Artifact、Git報告をSynthetic Fixtureで送信する | 旧世代を拒否し、実行中TaskをWAITINGにし、Browser再ログイン・Runner再認証後に新しいExecutionだけを許可する | 旧世代を受理、二重反映、照合前Commit・Push・PRを許可した場合は`FAIL` | Verifier、Evaluator、Security担当 |
| Runner切断から復旧 | 要件記載の現行初期値であるHeartbeat 10秒、OFFLINE 30秒、Lease更新不能60秒、停止猶予30秒を測定条件として記録し、B-08の変更承認の有無を分ける | 現行または承認済み改訂値を満たし、同じRunner ID・新Session・新Execution、Checkpoint・Worktree・Git・操作履歴照合、旧更新拒否を確認する | B-08が未承認のまま改訂値を使う、未測定、別Runnerへ自動移行、停止不能は`BLOCKED_UNAPPROVED`または`FAIL` | Local Runner実装担当、運用担当、Product責任者 |
| Cancel後のローカル整理 | Cancel済みTaskを持つRunnerの再接続後に、旧Executionのprocess group消滅とWorktree破棄対象化を確認し、直後1回、失敗時5秒間隔で3回の合計4 attemptを測定する | 整理中と上限後はRunner接続を維持して`PAUSED`、上限後は`CANCEL_CLEANUP_FAILED`とし、全段階完了後の手動再試行だけで`AVAILABLE`へ戻る。stale Resultと再開を拒否する | 5秒間隔、4 attempt、`PAUSED`、理由Code、手動再試行、または安全な画面表示が不成立なら`FAIL`。B-03の対象外であるRemote操作やWorktree自動削除を実行しない | Local Runner実装担当、運用担当、Product責任者 |
| 復旧後のRollback | 復旧後に新しいExecutionで再開できる状態と、再開できない状態をSynthetic Fixtureで作り、Task・Lease・Artifact・Auditの状態を照合する | 再開条件が明示され、復旧前の外部操作を再実行せず、Rollback手順を実行して結果を記録できる | 再開条件不明、旧Process継続、Rollback不能、Audit欠落は`FAIL`または`BLOCKED_UNMEASURED` | 運用担当、Verifier、Evaluator |

Backup先、契約先、配置地域、料金、外部接続はB-07 Revision 3の選択条件に従う。この表は外部Resourceを作成・選択・接続せず、B-07承認だけで契約、Credential発行、Data Uploadを実行しない。承認済みの試験環境がない場合はSynthetic Fixtureだけで仕様確認し、Release Backup成功とは扱わない。VPS外BackupはAmazon S3 Standard東京（`ap-northeast-1`）を使い、S3 Block Public Access、SSE-S3、TLS、最小権限IAM、既存Application側AES-256-GCM送信前暗号化を確認する。

### 5.2 復旧時の安全境界

- 復元前のExecution、Lease、Browser Session、Runner Session、未完了Command、Runner Device Credentialを失効させ、実行中TaskをWAITINGにする。
- 復元世代、Checkpoint、Worktree、Local Git、Remoteを照合するまで、新しい実行、Commit、Push、PR、Artifact登録を開始しない。
- Runner再接続は同じRunner IDを維持するが、Session IDとExecution IDを新しくする。切断前の更新や結果は受け付けない。
- DBだけ、Artifactだけ、Auditだけの部分復元を成功とせず、同一整合点とProject分離を確認する。

## 6. Data種別ごとの保存、保持、削除、暗号化

Artifact容量、添付本体の保持・削除猶予、暗号化方式・鍵管理、Backup世代はB-04 Revision 2で承認済みである。Backup先はB-07 Revision 3でAmazon S3 Standard東京（`ap-northeast-1`）とし、Block Public Access、SSE-S3、TLS、最小権限IAM、既存Application側AES-256-GCM送信前暗号化を外部Resource作成前に確認する。実際の契約、Resource作成、Credential発行、Data Uploadは別途明示承認を要する。以下は保存場所、削除の安全境界、外部操作の承認条件を分ける表である。

| Data種別 | System of Recordと保存場所 | Backup対象 | 保持・削除条件 | 暗号化要否と未承認扱い | Owner・Gate |
| --- | --- | --- | --- | --- | --- |
| Request、Task Contract、Task、Task Group、Execution、Approval、Human Gate、Workflow State | Control ServerのDB。Project Scope、Version、状態、参照Evidenceを保存する | DB Backupへ含める | ActiveなTask、Decision、Audit参照がある間は勝手に削除しない。削除・取消し・Project離脱は認可されたWorkflowとAuditを通す。Project削除時のData保持・消去は別Decisionとする | 通信・保存時の保護要件を満たす。方式と鍵管理はB-04のStorage境界に従う | Product責任者、運用担当、Security担当 |
| 構造化Evidence、Task Summary、判断根拠、構造化Test結果、Map・Impact参照 | Control Server。相対PathやSymbol本文を複製せず、Map Node IDとArtifact Metadataを参照する | DB・Artifact Backupへ含める | 構造化Artifact MetadataとしてProject存続中に自動削除しない。削除記録をAuditとBackupへ反映する | Secret検査後に保存し、DBとArtifact Volumeの暗号化Storage、B-04の鍵管理境界に従う | Security担当、運用担当。B-04 |
| User確認済み添付、選択Code Snippet、Diff抜粋、Log抜粋、Screenshot | Secret検査後、User確認を得たものだけControl Serverへ保存。未加工Session、完全Diff、Raw Log、Build ArtifactはLocal Runner | 保存を確定した内容だけArtifact Backupへ含める。削除記録もBackupへ含める | Project合計1 GiB、添付1件25 MiB、構造化Artifact1件1 MiBを超える新規保存を拒否し、自動削除しない。終端Taskかつ有効参照がなくなった時点を起点に0〜60日保持、60日目`PENDING_DELETION`、60〜90日猶予、90日目再確認削除とする。参照が戻れば予定を解除し、失敗は`DELETE_FAILED`として本体を保持して翌日再試行する。予定化、解除、成功、失敗、再試行をAuditへ記録する | Artifactごとのrandom IVと認証Tagを持つAES-256-GCMで暗号化する。添付暗号化鍵はVersion付きでRepository、DB、Artifact、Backupへ保存しない。VPS外Backupは既存Application側AES-256-GCMで送信前暗号化し、S3側でもSSE-S3を使用する。Backup専用鍵はArtifact暗号化鍵と分離し、VPSの`/etc/awop/secrets/backup-encryption-key.json`から読み込む。Secret directory=`0700`、file=`0600`、Base64 decode後32 bytes、初期Releaseは単一active keyとし、同一key/versionのOffline recovery copyを別保管する | Security担当、Project Admin。B-04 |
| Audit Event | Control Serverの追記型Audit。Credential、Token、Secret候補、Raw Logを保存しない | DB Backupへ含め、復旧後のEventと復元世代を照合する。Artifact削除記録も含める | Artifact lifecycle AuditはProject存続中に自動削除しない。添付本体削除後もArtifact ID、種別、容量、Hash、作成者、作成日時、削除日時、削除理由、Audit Eventを保持する | DBとArtifact Volumeの暗号化Storageを使い、Secret、鍵、IV、認証Tagその他の暗号化内部値を画面・Log・Auditへ出さない | Security担当、運用担当。B-04 |
| Runner metadata、Runner ID、Owner、Binding、状態、Session参照、Heartbeat・Leaseの履歴 | Bindingと非秘密状態はControl Server。Runner Device Credential、Local Path、Git・AI認証情報、Worktree、Checkpoint、Raw LogはLocal RunnerのKeychainまたはLocal領域 | 非秘密のBinding・状態はDB Backup。Credential Secret、Local Path、Raw LogはControl ServerやBackupへ送らない | Runner削除・Owner権限喪失ではRunnerを停止しCredentialを失効させる。安全停止とAudit後のLocal Credential削除、metadata保持期間は承認済みLifecycleへ従う | Credential、Token、Local PathをControl Serverへ保存しない。鍵管理・削除方式の未承認部分は実装・Releaseを止める | Local Runner実装担当、Security担当。B-04/B-08 |
| Backup set、世代、整合点、検証結果、復元世代 | DBとArtifactのVPS外Backup。Amazon S3 Standard東京（`ap-northeast-1`）の非公開Bucketを使う | DBとArtifactを同じ整合点で12時間ごとに含め、RPO最大12時間、直近5回の成功世代を保持する。非秘密Metadata、世代、検証結果、削除記録をAuditへ参照付けする | 6世代目の成功後に最古の成功世代を削除する。Backup失敗時は既存の最終成功世代を削除せず異常を通知し、古いBackupを部分書換えしない。移行時は5成功世代を新規保存先へ移し、Checksumと復元成功を確認した後だけ旧保存先と旧契約を削除する | VPS外送信前に既存Application側AES-256-GCM Backup暗号化を必須で使用し、S3側でSSE-S3、Block Public Access、TLS、最小権限IAMを確認する。料金、Data transfer、復元時のRequestは契約前と運用中にAWS公式Pricingで確認する | 運用担当、Security担当、Product責任者。B-04/B-07 |

「保持する」と「永久に保持する」は同義ではない。B-04で承認した添付本体Lifecycle以外のDataは、Project削除時の別Decisionがない限り自動削除せず、対象、削除理由、依存参照、Backup反映、Auditを確認できるまで安全側で保持する。Artifact lifecycle AuditとMetadataはProject存続中に自動削除しない。

## 7. Release Readiness Gate

### 7.1 Gate表

| Gate | 必須Evidenceと合否 | 未承認・未測定・矛盾時の安全側 | 決定者 |
| --- | --- | --- | --- |
| `RR-QUALITY` | AC-02、AC-08、AC-10、AC-17、AC-21、20.1の検証Snapshot、Verifier・Evaluator結果、関連Auditが同じRelease Candidateを指す | 一つでも未測定、Version不一致、重大障害、旧実行受理があればRelease不可 | Verifier、Evaluator、Product責任者 |
| `RR-CAPACITY` | 承認済み容量Profileに対する同時利用、Runner、Scanner、Map、Artifact、APIの測定が完了し、全条件を満たす | Profileまたは閾値が未承認、測定なし、飽和、越境、重複副作用は`BLOCKED`。VPS構成へ合わせて条件を緩めない | 運用担当、Product責任者 |
| `RR-RECOVERY` | RPO、RTO、Backup頻度、整合点、復元世代、旧実行拒否、DB・Artifact復元、RollbackのEvidenceが承認済み条件を満たし、B-07 Revision 3のAmazon S3 Standard東京（`ap-northeast-1`）、Block Public Access、SSE-S3、TLS、最小権限IAM、既存Application側AES-256-GCM送信前暗号化を満たす | B-08が未承認、RTOが未承認、B-07の構成・料金・Data配置または外部操作の個別承認が未確認、復旧試験未測定、照合前に再開可能ならRelease不可 | 運用担当、Security担当、Product責任者 |
| `RR-DATA-LIFECYCLE` | Request、Evidence、Audit、Runner metadata、Backupの保存場所、B-04承認済みのArtifact容量・保持・削除・暗号化・Key管理・Audit反映を対応付け、Backupは非公開・送信前暗号化・同一世代条件を満たす | B-04の承認値からの逸脱、測定不足、送信先不明、Secret境界不明、B-07承認値との不一致、個別承認なしの契約・Resource作成・Data Uploadなら本番保存とReleaseを開始しない | 運用担当、Security担当、Product責任者 |
| `RR-RUNNER-DISTRIBUTION` | B-06承認済みの正式配布入口、Apple Silicon／macOS 26.x対応、Version付きZIP、Node.js 24 runtime同梱、checksum、Developer ID署名、Apple notarization成功、User scope lifecycle、LaunchAgent、Pairing、失敗時の安全停止を対応付ける | 未署名、notarization未成功、checksum不一致、未対応OS／CPU、migration失敗、User scope外の導入、証明書Private Keyの不適切な保存は公開・有効化不可。実署名、notarization、Upload、Keychain、LaunchAgent操作を明示承認なしに実行しない | 運用担当、Local Runner実装担当、Security担当、Product責任者 |
| `RR-RUNNER-TIMING` | B-08の現行値または改訂値を明示し、Heartbeat、OFFLINE、Lease停止、正常停止、強制終了、再接続を実測する | B-08がOPEN、測定なし、旧Execution受理、別Runner移行、停止不能なら正式なEnd-to-End Gateを通さない | Local Runner実装担当、運用担当、Product責任者 |
| `RR-AUDIT` | 対象Event、共通項目、Project別閲覧権限、再送一度性、拒否、失効、削除・復旧のAuditを確認する | Event欠落、権限越境、秘密情報保存、削除の追跡不能はRelease不可 | Security担当、運用担当 |

Release Readinessは、20章の受け入れ結果、三回連続Demo、Project分離、停止前Execution拒否、Secret送信防止、VPS再起動・Backup復元後の照合を含め、すべてのGateが`PASS`である場合だけ通過する。Securityまたは整合性条件が満たせない場合、条件を黙って緩めず、予備期限への延期または明示的なScope変更へ送る。

### 7.2 Gate状態の更新

- GateのEvidenceはRelease Candidate、基準Commit、Test Plan、決定Version、復元世代を固定して評価する。
- Feature Freeze後に修正した場合、関連する回帰Test、復旧試験、Demo、Audit確認を再実行する。
- B-08が`OPEN`のままなら、Runner timingのGateを`BLOCKED_UNAPPROVED`から`PASS`へ手動変更しない。B-07は承認済みの構成・価格・Data配置・Domain・Backup条件を使うが、契約、Resource作成、Credential発行、Data Upload、外部設定変更のEvidenceがない状態をRelease Backup成功や`PASS`と扱わない。B-04は承認済み値と測定Evidenceが一致した場合だけ`PASS`候補とする。
- Scope変更で条件を満たす場合も、対象機能、受け入れ条件、Demo、公開形態への影響を記録し、別の承認を得る。

## 8. ACと関連要件のCoverage

| 要件 | 対応表 | 測定・合格 | 否定・未定義の検査 |
| --- | --- | --- | --- |
| AC-02 RequestからDONEまで | 2章のVerifier・Evaluator・Snapshot、7章`RR-QUALITY`。`requirements/04-workflow.md` 7.6〜7.9、`requirements/11-release-plan.md` 19.5 | 同じRelease CandidateでVerifier・Evaluator、Finalizer、Remote統合、Baseline Map、DONE条件を照合し、Demoを3回連続成功 | 検証後変更、Commit・Remote・Map不一致、Demo失敗、Evidence欠落は`RECHECK_REQUIRED`または`FAIL` |
| AC-08 Runner切断 | 5章のRunner切断から復旧、7章`RR-RUNNER-TIMING`。`requirements/05-local-runner.md` 8.4・8.6、`requirements/07-conflict-and-gates.md` 12.5、`requirements/10-deployment-and-quality.md` 18.3 | 要件記載の現行初期値と承認済み改訂値を区別し、Heartbeat、OFFLINE、Lease、停止、Checkpoint、同じRunner IDの新Executionを実測する。Cancel済みTaskの再接続後はB-03の合計4 attempt、5秒間隔、`PAUSED`、`CANCEL_CLEANUP_FAILED`、手動再試行、全段階完了後の`AVAILABLE`を確認する | 旧Execution更新、別Runner自動移行、Checkpoint不一致、切断中Cancel後の再開、B-03の上限超過または安全情報漏えいは`FAIL` |
| AC-10 Private Repository | 3章Data境界、4章Artifact容量、7章`RR-DATA-LIFECYCLE`。`requirements/09-interface-and-artifacts.md` 15.3・15.4・16.1〜16.3、`requirements/10-deployment-and-quality.md` 18.1 | Synthetic RepositoryでLocal Path、Git・AI認証情報、完全Diff、Raw Log、未加工SessionがControl Serverへ送られず、確認済み添付だけSecret検査後に保存されること、Project 1 GiB・添付25 MiB・構造化Artifact1 MiB、AES-256-GCM、鍵非保存、Metadata／Audit保持を確認する | 秘密情報、未検査Data、Project外Data、未知Repository、保存先不明、上限到達時の自動削除、暗号化または鍵管理逸脱は送信・保存を拒否 |
| AC-17 Backup復元後の旧実行拒否 | 5章復元世代、7章`RR-RECOVERY`。`requirements/10-deployment-and-quality.md` 18.3、`requirements/09-interface-and-artifacts.md` 15.1・16.3、B-06配布Gate | DBとArtifactを同じ整合点で12時間ごとにBackupし、RPO最大12時間、直近5回の成功世代を保持、6世代目成功後の最古削除、失敗時の最終成功世代保持、削除記録の再適用を確認する。復元世代を更新し、旧Session・Credential・Command・Result・Event・Artifact・Git報告を拒否し、TaskをWAITINGにして再認証・照合後だけ新Executionを許可する。Runner再認証・再配布を行う場合はB-06承認済みのVersion付きZIP、対応環境、checksum、署名・notarization確認を使用する | 旧世代の受理、二重反映、照合前外部書込み、部分復元の成功扱い、削除済みArtifactの新世代混入、失敗時の最終成功世代削除、未検証Runnerの有効化は`FAIL` |
| AC-21 外部送信とSecret検査 | 3章Audit・Data境界、4章Scanner Queue、7章`RR-QUALITY`。`requirements/09-interface-and-artifacts.md` 16.3・16.4、`requirements/05-local-runner.md` 8.3、`requirements/10-deployment-and-quality.md` 18.1・18.5 | Synthetic Artifactを投入し、Secret ScannerがAI Worker枠を使わず設定済み範囲で検査し、Secret候補・検査不能を隔離、必要工程だけを止めることを確認 | 未検査送信、隔離漏れ、Queue上限超過、ProviderまたはRepository外部通信の未許可は`FAIL` |
| 20.1 共通の安全確認 | 3〜7章のProject Scope、Event一度性、Data境界、復旧、Runner権限。`requirements/09-interface-and-artifacts.md` 15.1〜15.4、`requirements/10-deployment-and-quality.md` 18.1〜18.3、B-06配布Gate | 未参加Project、未知Repository、重複操作ID、停止前Execution、再起動・復元後、不要Credential・Pathへのアクセス、B-06の対応環境・Version付きZIP・checksum・署名・notarization・User scope lifecycleをSynthetic Testまたは承認済み実機Testで確認 | 存在推測、重複副作用、旧状態受理、越境、照合前再開、不要Data送信、未署名・未検証Runnerの公開または有効化は`FAIL` |

Coverageが要求する測定値、承認済み閾値、Evidence Versionのいずれかを欠く場合、Coverage行は未完了であり、Release Gateを通過したことにしない。

## 9. 未決定値、矛盾、重複副作用の検査

### 9.1 文書と決定記録の検査

1. 各表の行に、対象、測定方法、合格条件、不合格・未定義時、決定者、Releaseへの影響があることを確認する。空欄は`BLOCKED_UNMEASURED`とする。
2. `open-decisions.md`のB-03〜B-07が`APPROVED`で、最終決定値、最新承認履歴、Decision Hashが一致し、B-08は`OPEN`のままであることを `awop-ops` の `npm run check:open-decisions` で確認する。B-07の承認は契約、Resource作成、支払情報登録、Credential発行、Backup Data Upload、外部設定変更の実行許可を意味しない。B-06の承認も実署名、notarization送信、Upload、実Keychain／LaunchAgent操作の実行許可を意味しない。
3. 本表に現れる具体的な数値は、要件記載の現行初期値、B-04またはB-07の承認値、またはACの明記値として出典を持つことを検索する。B-07の2 GB／4 GB構成とDomain価格は承認済み条件であり、Backup保存先のProviderと料金は外部Resource作成前に再確認する。出典のない数値、料金、保持期間、RPO、RTO、容量値は削除する。
4. `PASS`と`BLOCKED_UNAPPROVED`、`ACTIVE`と`REVOKED`、現行復元世代と旧復元世代、保存済みAuditと削除済みAuditが同時に成立していないことを検査する。相互排他的な状態が同時に存在する場合は`INCONCLUSIVE`として停止する。
5. 同じData種別のSystem of Record、Backup範囲、削除起点、暗号化要否が複数表で矛盾しないことを照合する。矛盾を補正せず、運用・Security・Product責任者へ返す。

### 9.2 実行結果と副作用の検査

1. 同じ`operationId`または`eventId`・同じ入力の再送、同じID・異なる入力、古いVersionをそれぞれ試し、保存済み結果、拒否、再読込の結果を確認する。
2. Verifier・Evaluator後にCode、Contract、Impact、Remote、Mapを一つずつ変更し、旧SnapshotでCommit、Push、PR、DONE、Map更新ができないことを確認する。
3. Backup復元前のSession、Credential、Command、Result、Event、Artifact、Git報告を送信し、旧世代がTask、Artifact、Auditへ二重反映されないことを確認する。
4. Secret検査不能、Secret候補、未許可Provider、未許可Repository外部通信を作り、Control Serverへの送信、Auditの秘密情報保存、後続工程の誤完了がないことを確認する。
5. Audit Eventの削除・保持処理を試験する場合は、削除操作者、対象、理由、時刻、Backup反映、後続参照を追跡できることを確認し、B-04の添付LifecycleとMetadata／Audit保持を満たさない実データの削除を行わない。

### 9.3 Release判定のFallback

表にない状態、測定不能、Decision Hash不一致、未承認値との比較、外部Resource未承認、状態Version不一致は、暗黙の`PASS`、自動Retry、Data削除、Runner移行、Release通過へ進めない。`BLOCKED_UNAPPROVED`、`BLOCKED_UNMEASURED`、`INCONCLUSIVE`、`FAIL`のいずれかを保存し、解除者、必要なEvidence、再測定手順を表示する。

## 10. B項目との依存

| B項目 | 本表の依存 | 現在の扱い |
| --- | --- | --- |
| B-03 | Cancel済みTaskのRunner再接続後ローカル整理、4 attempt、5秒間隔、`PAUSED`、`CANCEL_CLEANUP_FAILED`、手動再試行、画面安全境界 | 承認済み値を`AC-08`、`AC-18`、`RR-RUNNER-TIMING`と影響Ticketへ適用する。Remote操作、Worktree自動削除、Task retryはローカル整理へ含めない |
| B-04 | Artifact容量上限、Metadata・添付・Auditの保持、削除起点・猶予・監査、保存時暗号化、鍵管理、Backup頻度・成功世代・削除記録反映 | 承認済み値を`RR-DATA-LIFECYCLE`、`RR-CAPACITY`、`RR-RECOVERY`と影響Ticketへ適用する。Project合計1 GiB、添付25 MiB、構造化Artifact1 MiB、0〜60日保持・60〜90日猶予・90日目削除、添付AES-256-GCM、既存Application側Backup AES-256-GCM送信前暗号化、S3 SSE-S3、RPO最大12時間、12時間ごと、直近5成功世代、手動復元を測定する |
| B-05 | 通常ProjectのGit自動化初期値、OFF時の手動経路、Commit→Push→Draft PRの順序、Snapshot照合・Operation ID・再送・Audit・安全停止 | 承認済み値を`AC-13`、`20.1`、`RR-QUALITY`と影響Ticketへ適用する。通常Projectは三操作OFF、Demo Projectは三操作ON、三設定は独立、OFFでも同じFinalizerを手動実行可能とし、自動／手動でSnapshot照合、Operation ID、再送、Audit、安全停止を共通利用する。前段完了後だけ後段を許可し、明示設定前の自動Git書込み、後段設定による前段迂回、Taskごとの追加Human Gateを認めない |
| B-06 | Runner配布入口、対応環境、Version付きZIP、Node.js 24 runtime、checksum、署名・notarization、証明書Private Key、User scopeのinstall・手動更新・uninstall、LaunchAgent、Pairing、安全停止 | 承認済み値を`AC-17`、`20.1`、`RR-RUNNER-DISTRIBUTION`と影響Ticketへ適用する。Apple Silicon／macOS 26.x限定、Developer ID Application署名、各Versionのnotarization成功確認、運用担当のKeychain／Offline recovery copyだけでのPrivate Key管理、旧Version・旧state保持を含む安全停止を確認する。実署名、notarization送信、Upload、実Keychain／LaunchAgent操作は個別承認と対象・Data・副作用の確認後に行う |
| B-07 | VPS、Domain、外部Backup先、契約先、配置地域、料金、移行・解約、外部Backupの作成先 | KAGOYA CLOUD VPS Ubuntu Server 26.04 LTSの2 GB初期構成、2 GB不合格時の4 GB再検証、Porkbun `awop.app`の購入直前Gate、Amazon S3 Standard東京（`ap-northeast-1`）のBlock Public Access、SSE-S3、TLS、最小権限IAM、既存Application側AES-256-GCM送信前暗号化、最新料金を測定・Reviewへ適用する。承認済み試験環境がなければ復旧仕様のSynthetic Testだけを行い、契約、Resource作成、Credential発行、Backup Data UploadなしにRelease Backup成功とは扱わない |
| B-08 | Heartbeat、OFFLINE、Lease更新不能、停止猶予、実測条件、安全余裕、AC-08の正式合否 | 要件記載の現行初期値を測定入口として記録するだけにし、改訂値を推測しない。実測・承認・正式E2E確認がそろうまで`RR-RUNNER-TIMING`を通過させない |

承認されたB項目は、管理簿、要件、Ticket、Test、Runbook、決定表へ同じ変更で反映し、Decision Hashと承認Evidenceを確認してからGateを再評価する。承認履歴だけを更新して本表のGateを開けない。

## 11. Review境界と参照

- 本表は`AWOP-13-07`、`AWOP-09-08`、`AWOP-09-10`、`AWOP-10-03`、`AWOP-10-08`、`AWOP-12-05`の測定・Review入口として使う。Verifier、Evaluator、Audit、容量、Backup、保持処理を実装しない。
- AI Worker、Supervisor、Verifierは承認者にならない。決定責任者、運用担当、Security担当、Product責任者の役割を入れ替えない。
- 外部VPS、Domain、Backup、Mail、Code Signing、監視サービスへの接続、契約、Resource作成は本表の範囲外であり、別途対象、操作、Data、影響範囲を示したユーザー承認を必要とする。
- CoordinatorはAC Coverage、B-07の構成・価格・Data配置・Domain条件との不一致時の再決定、B-08など未承認値のFallback、B-03〜B-07承認値の適用、Data種別ごとの所有、復旧の整合点、Release GateをReviewし、承認または要件変更があれば新しいSummaryへ記録する。
