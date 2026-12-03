# AWOP-13-15: B-03 Cancel後処理・B-04 Artifact保持暗号化の承認値反映

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/05-local-runner.md` 8.4、`requirements/07-conflict-and-gates.md` 12.5、`requirements/09-interface-and-artifacts.md` 14・16、`requirements/10-deployment-and-quality.md` 17・18、`requirements/12-acceptance-scenarios.md` AC-08・AC-10・AC-17・AC-18、`requirements/13-decisions.md` B-03・B-04
- 対応AC：AC-08、AC-10、AC-17、AC-18、20.1、Decision管理簿整合Gate
- 依存：AWOP-13-14（DONE）、B-03 Revision 1とB-04 Revision 1の責任者・必須Review承認（2026-08-30T19:23:00Zに確認済み）

## 目的

B-03とB-04の承認済み具体値をDecision管理簿、現行要件、未完了Ticket、決定表へ一貫して反映し、後続実装が仮の再試行回数、保持期間、容量、暗号化方式、Backup世代を採用しない状態にする。

## 承認済み方針

### B-03 Cancel後のRunner後処理

- 対象は、Cancel済みTaskを持つRunnerが再接続した際のローカル後処理とする。旧ExecutionのAI CLI、Test、Build、Repository由来Commandのprocess groupを終了して消滅を確認し、stale Resultと再開を拒否し、Task用Worktreeを破棄対象として記録する
- Worktreeの自動削除、PR Close、Remote Branch削除、Revert、Task retry、新しいCheckpoint・Test・Diff作成は含めない
- 再接続直後に1回実行し、失敗時は5秒固定間隔で3回再試行する。合計4 attemptとする
- 再試行中と上限到達後はRunner接続を維持してAvailabilityを`PAUSED`にし、新しいTask受領と`AVAILABLE`遷移を拒否する。上限後の理由Codeは`CANCEL_CLEANUP_FAILED`とする
- 上限後もHeartbeat、状態表示、手動再試行を許可する。Ownerが原因を解消して手動再試行し、全段階の完了確認後だけ`AVAILABLE`へ戻せる。強制完了または迂回操作は設けない
- 画面Titleは「Cancel後のローカル整理を完了できませんでした」とする。失敗段階、安全な理由Code、attempt数、最終試行日時、Task ID、Runner表示名を示し、絶対Path、Raw Log、Command出力、Secretを表示しない
- 操作は「再試行」と「手順を表示」に限定する。process終了失敗ではRunner再起動、必要ならMac再起動、Worktree破棄対象化失敗ではDisk、Repository access、Permission確認を案内し、解消しなければ診断IDとVersionを運用担当へ渡す

### B-04 Artifact保持・削除・暗号化・Backup

- Control Serverへ保存するのは構造化ArtifactとUser確認済み添付だけとする。完全Diff、Raw Log、Build Artifact、未加工SessionはLocal Runnerに置き、QuotaとBackup対象から除外する
- 容量上限はProject合計`1 GiB`、User確認済み添付は1件`25 MiB`、構造化Artifactは1件`1 MiB`とする。上限到達時は新規保存を拒否して自動削除せず、完了必須Artifactを保存できないTaskは完了させない
- 構造化Artifact MetadataとArtifact lifecycle AuditはProject存続中に自動削除しない。Project削除時の保持・消去は別Decisionとする
- 添付本体の保持起点は、関連Taskが終端状態になり、かつTask、Human Gate、Decision、Release Evidence等の有効参照がなくなった時点の遅い方とする。0〜60日は通常保持、60日目に`PENDING_DELETION`、60〜90日は30日の猶予、90日目に参照を再確認して削除する
- 猶予中に有効参照が戻れば削除予定を自動解除する。削除失敗は`DELETE_FAILED`として本体を保持し、削除済みと記録せず翌日に再試行する。予定化、解除、成功、失敗、再試行をAuditへ追記する。強制削除機能は初期リリースに含めない
- 添付本体削除後もArtifact ID、種別、容量、Hash、作成者、作成日時、削除日時、削除理由、Audit Eventを保持する。Download／Exportなど未定義の利用機能を追加しない
- DBとArtifact Volumeは暗号化Storageを使う。添付本体はArtifactごとのrandom IVと認証Tagを持つAES-256-GCMで暗号化する。BackupはVPS外送信前に別鍵で暗号化する
- 鍵はVersionを持ち、Repository、DB、Artifact、Backupへ保存しない。初期リリースでは外部KMSを必須にせず、運用者のmacOS KeychainとOffline recovery copyで管理する。Secret、鍵、IV、認証Tagその他の暗号化内部値を画面・Log・Auditへ出さない
- DBとArtifactを同じ整合点で1日1回Backupし、直近3回の成功世代を保持する。4世代目の成功後に最古を削除する。Backup失敗時は既存の最終成功世代を削除せず、異常を通知する
- 古いBackupを部分書換えせず、削除済みArtifactを新世代へ含めない。削除記録をBackupに含め、復元時はArtifactを提供する前に削除記録を再適用する
- 復元は障害復旧時に運用者が手動実行し、本番公開前に復元Testを一度行う。個別Artifact復元、User向け復元、自動復元は追加しない
- 外部Backup先、契約先、配置地域、実際に使うStorage／Backup製品はB-07へ残し、今回固定しない

## Write Scope

- `requirements/05-local-runner.md`
- `requirements/07-conflict-and-gates.md`
- `requirements/09-interface-and-artifacts.md`
- `requirements/10-deployment-and-quality.md`
- `requirements/12-acceptance-scenarios.md`
- `requirements/13-decisions.md`
- `docs/adr/0002-database-table-definitions.md`
- `implementation-tasks/05-local-runner/tickets/AWOP-05-09.md`
- `implementation-tasks/05-local-runner/tickets/AWOP-05-09-C1-lease-watchdog-stop.md`
- `implementation-tasks/05-local-runner/tickets/AWOP-05-09-C2-reconnect-reconcile-resume.md`
- `implementation-tasks/05-local-runner/tickets/AWOP-05-09-C3-recovery-fault-injection.md`
- `implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-11.md`
- `implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-11-C2-cancel-auth-offline-races.md`
- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-03-project-dashboard.md`
- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-03-C1-waiting-actions-ui.md`
- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-03-C2-dashboard-role-state-tests.md`
- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-08-artifact-storage.md`
- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-08-C0-artifact-storage-contract.md`
- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-08-C1-manual-preview-share.md`
- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-10-audit-events.md`
- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-10-C0-audit-event-append-only-store.md`
- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-10-C1-audit-ingress-search-auth.md`
- `implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-03-consistent-backups.md`
- `implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-03-C0-backup-generation-checksum.md`
- `implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-03-C1-backup-retention-integrity.md`
- `implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-08-capacity-test.md`
- `implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-08-C0-load-data-metrics.md`
- `implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-08-C1-soak-capacity-decision.md`
- `implementation-tasks/12-acceptance-scenarios/tickets/AWOP-12-05-runner-faults.md`
- `implementation-tasks/13-decisions/ACTION-MATRICES.md`
- `implementation-tasks/13-decisions/QUALITY-DECISIONS.md`
- `implementation-tasks/13-decisions/TRACEABILITY.md`
- `implementation-tasks/13-decisions/open-decisions.md`
- `implementation-tasks/13-decisions/tickets/AWOP-13-15-b03-b04-approved-decisions.md`
- `implementation-tasks/EXECUTION_ORDER.md`
- `implementation-tasks/summaries/tickets/13-decisions/AWOP-13-15/`

WorkerはTicket状態、DONE Ticket、過去Summary、Product Source、Schema、Migration、Test、Package、画像、`.agents/`を変更しない。

## 対象

- [x] B-03とB-04をRevision 1の`APPROVED`へ変更し、最終決定値、承認記録、Decision Hash、承認履歴を同じ正規化値で記録する
- [x] B-03の再試行、`PAUSED`、`CANCEL_CLEANUP_FAILED`、安全な画面文言と解除手順を現行要件・未完了Ticket・決定表へ反映する
- [x] B-04の保存対象、Quota、保持、削除、Audit、AES-256-GCM、鍵管理、3世代Backup、手動復元を現行要件・未完了Ticket・決定表へ反映する
- [x] B-07に残す外部Backup先・契約・製品選定と、B-04で承認した暗号化・世代・復元境界を混同しない
- [x] 既存のAWOP-13-14受入済み差分とCoordinator規約変更を保持し、本Ticketの変更へ混ぜて上書きしない
- [x] Summaryに反映Path、Decision Hash、Validation、意図して残した未決定事項と既存Baseline失敗を記録する

## 対象外

- Product Source、Schema、Migration、Test、UI Component、Runner、Backup、削除Job、暗号化処理の実装
- Download、Export、個別Artifact復元、User向け復元、自動復元、強制削除、外部KMS、Object Storage抽象化の追加
- 外部Backup先、VPS、Storage製品、契約先、価格、配置地域の選定
- 外部Service接続、Data送信、Package導入、GitHub操作、Push、PR作成
- Project削除時のData保持・消去Policy
- DONE Ticketと過去Summaryの歴史改変

## 受け入れ条件

- [x] B-03とB-04が`APPROVED`で、Revision、責任者、必須Review、最終決定値、Decision Hash、最新承認履歴が一致する
- [x] Cancel後処理は合計4 attempt、5秒間隔、上限後`PAUSED`、`CANCEL_CLEANUP_FAILED`、手動再試行、全段階完了後だけ`AVAILABLE`として一意に読める
- [x] Cancel後処理からWorktree自動削除、Remote操作、Task retry、強制完了、Raw Log・絶対Path表示が導かれない
- [x] ArtifactのProject合計`1 GiB`、添付`25 MiB`、構造化Artifact`1 MiB`、0〜60日通常保持、60〜90日猶予、90日目削除が一意に読める
- [x] 有効参照による削除予定解除、`DELETE_FAILED`、翌日再試行、Metadata・AuditのProject存続中保持が一貫する
- [x] Storage暗号化、添付AES-256-GCM、別鍵のBackup暗号化、Version付き鍵、鍵の保存禁止範囲が一貫する
- [x] 1日1回、直近3成功世代、4世代目成功後の最古削除、Backup失敗時の最終成功世代保持、手動復元と削除記録再適用が一貫する
- [x] B-07は外部Backup先・契約・製品・配置地域について`OPEN`を維持し、未承認の外部接続を要求しない
- [x] DONE Ticket、過去Summary、Product Source、Schema、Migration、Test、Package、画像、`.agents/`に本Ticket由来の変更がない
- [x] 変更がWrite Scope内に限定され、未定義のDownload／Export／復元UI等を追加していない

## 検証

- [x] `rg`で現行要件、未完了Ticket、決定表、ADR、実行順のB-03／B-04参照を確認し、承認値と未決定境界が一致することを確認する
- [x] Decision Hashを既存Checkerの正規化規則で計算し、現在値と最新承認履歴が一致することを確認する
- [x] `npm run check:decisions`（既存Baseline失敗は本Ticket固有か切り分ける）
- [x] Ticket ID、依存、Traceability、見積もりの整合確認
- [x] `git diff --check`

## Coordinator実行記録

- Group：AWOP-13-15
- Integration target：`codex/awop-13-13-b01-decision`
- Group Branch：`codex/awop-13-14-remove-work-area-capability`
- 所有者：Coordinator
- Base commit：`6f4dd7ff39d37052b527ed7f33c59124d3d5fe74`
- Worktree：現在のDecision反映用Group Branch。受入済みAWOP-13-14とCoordinator規約変更を分離済み
- Child Task：AWOP-13-15、担当WorkerはDispatch時に決定

## 実装メモ

B-03はProduct責任者、Local Runner実装担当、運用担当のReviewを同一の開発責任者が完了した。B-04は運用担当、Security担当、Product責任者のReviewを同一の開発責任者が完了した。役割は記録上分離し、人数を増やしたと解釈しない。

現在のGroup BranchにはCoordinatorが受入済みのAWOP-13-14と、Download／Exportを正本なしに追加しないCoordinator規約のCommitがある。Workerはこれらを削除、巻戻し、再構成せず、本TicketのWrite Scopeだけを追加変更する。
