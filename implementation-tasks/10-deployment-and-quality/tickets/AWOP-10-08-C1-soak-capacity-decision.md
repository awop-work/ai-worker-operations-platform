# AWOP-10-08-C1: 負荷・復旧境界のコード検証

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 17.1、18.5、18.6、[12](../../../requirements/12-acceptance-scenarios.md) AC-23、[13](../../../requirements/13-decisions.md) B-04、B-09
- 対応AC：AC-23、20.1（コード契約）。Release ReadinessのB-09 Gateは別途維持
- 親チケット：AWOP-10-08
- 依存：AWOP-10-08-C0、AWOP-02-09、AWOP-06-09、B-04 Revision 2

## Write Scope

- `tests/integration/awop-10-08-c1-capacity-contract.test.ts`（既存Testで未確認の動作がある場合だけ作成）

## 目的

運用担当が2026-09-29に実VPSの容量実測を受け入れ条件から撤回したため、既存の自動TestでQueue公平性、安全処理、再起動後の永続状態回復、B-04のQuotaとBackup保持のコード契約を確認する。実VPSの容量合否やProduction上限は判断しない。

## 対象

- [x] Project単位・サービス全体のQueue／Job上限、予約安全処理、Project公平性、拒否／再試行、部分状態なしのTestを照合する
- [x] Heartbeat、Cancel、Lease失効、safe stop、Execution Result／Report受領と再起動後の永続状態回復のTestを照合する
- [x] Project 1 GiB、添付25 MiB、構造化Artifact1 MiBのQuota超過拒否と自動削除なしのTestを照合する
- [x] Backupの12時間周期、5成功世代保持、6世代目後の最古削除、失敗時の最終成功保持のTestを照合する

## 受け入れ条件

- [x] 既存の合格済みTestが上記コード契約を覆い、不要な重複Testを追加していない
- [x] B-04固定QuotaとBackup保持を変更せず、コード境界のEvidenceを示せる
- [x] B-09のProduction値、2 GB／4 GB容量合否、実VPSの復旧や遅延を未確認として区別する

## 検証

- [x] Project公平性、Admission上限、予約安全処理、再起動後回復の既存Unit／Integration／専用DB Testを確認する
- [x] B-04のQuota、Backup世代保持、失敗時保持の既存Unit／Integration Testを確認する

## B-07反映

B-07 Revision 3のVPS構成と容量不足時の対応条件は変更しない。本Ticketでは2 GB構成を合格／不合格と判定せず、4 GBへの変更や外部Backup送信を実施しない。

## 実測準備（2026-09-28）

運用担当は実Stagingが試験専用で、他の利用者と保持すべきDataがなく、AWOP-10-08用の合成Data追加を許可した。Soakの負荷上限と停止条件、VPS再起動、Memory圧迫、4 GBへの構成変更、外部Backup送信はこの回答だけでは承認済みとしない。C0の安全な実測入口、後片付け、2 GBの観測項目が揃ってから、操作と影響を特定して実行する。

## 先行するテストコード確認（2026-09-29）

運用担当はC0だけでなくC1についても、まず自動Testで動作を担保できる状態へ進めるよう依頼した。C0の製品安全経路と局所Testは成立済みで、実VPS計測は未受入である。この固定済みContractを使い、C1のSoak対象となるQueue／Admission／Project公平性／安全処理、再起動後の永続状態回復、B-04のQuotaとBackup世代保持について、既存の`tests/load/`、`tests/integration/`、`tests/unit/`の有効なTestと直近の成功Evidenceを照合する。既に確認済みの動作にはTestを追加・再実行しない。実際に欠ける動作があれば、上記のC1専用Pathに最小限の自動Testだけを追加し、対象Test・型・Lintを検証する。新規DB Testは専用`awop_test`の隔離SchemaとCleanupを必須とし、Coordinatorが差分を確認後に非Skip実行する。製品Sourceの変更が必要ならPathと理由をReportし、この先行割当では触れない。Staging、GitHub、製品DB、Credentialには接続しない。

この割当はTestコードと既存Evidenceの確認に限る。実Soakの継続時間・負荷上限・停止条件、VPS再起動・Memory圧迫、2 GB／4 GBとB-09の容量判定、外部Backupは未実施・未承認のまま区別する。正式なC1の受入条件は変更しない。

## Coordinator回収と次の割当（2026-09-29、attempt 1）

Workerの3件中2件失敗は、古いSession WorktreeのBackup実装（24時間・3世代）を対象にした結果だった。`awop-control-plane`の現行`main`にはAWOP-10-03-R6のCommit `5ac01d4`が入り、12時間・5成功世代の実装とUnit／Integration Testが存在する。追加された`tests/integration/awop-10-08-c1-capacity-contract.test.ts`は旧API名を使い、現行`main`では重複・不適合となる。Reportと実差分を確認して`_collect`したが、このTestをC1の保証として採用しない。次のWorkerは自分が追加したこの1ファイルだけを削除し、現行`main`のAWOP-10-03-R6受入EvidenceとC1の既存Queue／Safety／Restart／Quota Testを読み取り照合する。成功済みTestの再実行や新しいTest追加はしない。C0の実測とC1の実Soak等は未完了のまま区別する。

## Coordinator回収（2026-09-29、attempt 2）

Workerは旧Branch用のC1専用Testを削除し、対象Pathが存在しないことを確認した。Reportと実Worktreeを確認して`_collect`した。現行`awop-control-plane:main`のAWOP-10-03-R6 `5ac01d4`には12時間周期・5成功世代保持・6世代目成功後の最古削除と失敗時保持を扱うUnit／Integration Testがあり、R6受入時に対象15件、Typecheck、Lintが成功済みである。C0とAWOP-06-09-R4の既存TestはQueue上限・公平性・認証付き安全処理、Quota拒否と部分状態なしを検証済み。今回のTestコード確認で新規Testは不要と判断し、同一Snapshotの成功済みTestは再実行していない。Session Worktreeは現行`main`より古いため、旧Branchでの2件失敗を現行製品の不具合と扱わない。実Soak、VPS再起動・Memory圧迫、2 GB／必要時4 GBの容量判断とB-09 Decision Evidenceは未実施であり、C1は`IN_PROGRESS`を維持する。

## 受け入れ範囲の改訂と次のWorker割当（2026-09-29）

運用担当は実VPS容量実測を撤回し、コード検証で親Ticketまで完了する方針を明示した。上記の実Soak・再起動・Memory圧迫・2 GB／4 GBの未実施記録は経緯として保持し、現行のC1受け入れ条件から外す。B-09と実VPS容量合否は未決定のままである。次のWorkerはC0の固定済みコード契約と現行`main`のR6を読み取り、上記の既存Testと過去の成功Evidenceが改訂後の対象・受け入れ条件を覆うか確認する。重複Testの追加・再実行、旧Session WorktreeへのR6移植、Staging／製品DB／GitHub接続をしない。コード条件を満たす場合は`completed`で報告する。

## Coordinator受入照合（2026-09-29、attempt 3）

Workerの変更Pathはなく、Reportと対象Worktreeの差分を確認して`_collect`した。古いC1専用Testは存在せず、重複Testを残していない。C0とAWOP-06-09-R4の専用DB非Skip成功EvidenceにQueue・Quota・安全処理の境界があり、既存のController再起動照合Testは未完了ReservationをDBから再読込して回復する経路を確認する。AWOP-10-03-R6の受入済みUnit／Integration 15件、Typecheck、Lintは12時間周期と5成功世代の保持・失敗時保持を確認済み。同一SnapshotのTestは再実行していない。実VPS復旧、2 GB／4 GB容量、B-09のProduction値は未判定とする。
