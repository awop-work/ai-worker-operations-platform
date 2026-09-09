# AWOP-13-05 DB排他・Operation Identity・内容同一性Spike

## 目的

専用Local PostgreSQLを正本として、短いTransaction、既存のSchema制約、Operation Identityで次の境界を実測する。

- TaskのClaim、Lease、Change Reservation、Task Groupの全件予約
- 同じOperationの再送、同じIDの異なる内容、逆順／stale Event
- 検証Snapshot、Commit、Remote、Map Versionの内容同一性

このSpikeは本番のController、全状態遷移、Migration、Consensus、分散Lock Service、Event Sourcingを実装しない。専用の合成Fixtureだけを使い、Test後にFixtureを同じTransactionで削除する。

## 実行境界

実DB試験は、`RUN_DATABASE_INTEGRATION=1` かつ `TEST_DATABASE_URL` が次の条件をすべて満たす場合だけ実行する。

- PostgreSQL protocol
- loopback host（`localhost`、`127.0.0.1`、`::1`）
- 専用Database名 `awop_test`

条件を満たさない場合、Testは接続せずSkipまたは明示エラーで停止する。`DATABASE_URL`、共有DB、外部PostgreSQL、Remote、Map、Artifactへ接続・送信しない。接続値、Credential、Raw Log、Fixture IDはSummaryや文書へ記録しない。

## 最小方式

### Claim／Lease／Reservation

1. Claim Transactionは`READ COMMITTED`を明示し、対象Taskを`SELECT ... FOR UPDATE`でロックする。
2. 現行Claim（`ACTIVE`／`WAITING`）を確認し、存在すれば副作用なしで拒否する。
3. ClaimとChange Reservationを同じ短いTransactionで作成する。
4. Lease Transactionも対象Taskをロックし、現行`HELD` Leaseを確認してからLeaseを作成する。
5. PostgreSQLの`claims_current_task_key`、`leases_held_task_key`、`leases_held_runner_key`を最後の制約境界として使う。

Claim・Reservationは同じTask行ロックの範囲で一体として扱う。TransactionがRollbackした場合、ClaimとReservationの片方だけが残らない。LeaseはExecutionの実行権だけを表し、ClaimとReservationを自動解放しない。

### Task Group

Task Group TransactionはGroup行、子Task行（安定した順序）の順に`FOR UPDATE`する。ReservedなGroup Assignmentまたは現行Claimが一つでもあれば、Assignment、子Task Claim、子Task Reservationを一切作らずに拒否する。成功時は同じTransactionで全子Taskを予約する。

`task_group_assignments_reserved_key`はGroupのReserved Assignmentを一つに制限する。部分受領を作らず、競合Transactionの勝者だけがAssignment 1件、子Task Claim 2件、Reservation 2件を持つ。

### Operation IdentityとEvent

Command OutboxのOperation IDとPayload Digestを一つの入力識別子とする。

- `INSERT ... ON CONFLICT (project_id, operation_id) DO NOTHING`で同じOperationの並行登録を一度だけ成立させる。
- 既存行のDigestが同じなら保存済み結果を返す（Replay）。
- Operation IDが同じでDigestが異なる場合はMismatchとして拒否し、Commandを追加しない。
- EventはExecution単位のSequenceをTask行ロック下で確認する。期待Sequence以外は拒否し、`DONE`更新を行わない。
- 同じSequence・同じOperation・同じDigestの再送はReplayとし、EventまたはTaskを二重更新しない。

既存の`command_outbox` Operation ID一意制約、`operation_results`のCommand／Result Sequence一意制約、`execution_events`のExecution／Event Sequence一意制約を利用する。共有Operation Identityのvalidatorは`src/awop-protocol/operation-identity.ts`を再利用し、Spike内で契約を再定義しない。

### 内容同一性

専用の内容識別レコードを新設せず、既存の`Evidence`と`MapVersion`を最小の保存先として使う。

| 識別項目 | 保存／照合先 |
| --- | --- |
| 検証Snapshot Digest | `evidence.content_digest` と `safe_summary.snapshotDigest` |
| Commit SHA | `map_versions.base_commit_sha` と `safe_summary.commitSha` |
| Remote Commit SHA | Transaction内で`repositories.current_commit_sha`と照合し、`safe_summary.remoteCommitSha`へ記録 |
| Map更新 | `map_versions`の`CURRENT`行と`source_digest` |

Task行をロックして既存Verification Snapshotを読み、5項目（Snapshot Digest、Commit、Remote、Map Version ID、Map Source Digest）がすべて同じ場合だけReplayとする。Remoteまたは既存Snapshotが一つでも不一致ならMap／Evidenceを変更せずMismatchとして拒否する。成功時はMap VersionとEvidenceを一Transactionで作成する。

## Isolation、Lock、Retry、失敗状態

| 操作 | Isolation | Lock範囲 | 成功 | 失敗／再試行 |
| --- | --- | --- | --- | --- |
| Claim／Lease | `READ COMMITTED` | 対象Task行。LeaseはClaim確認後に同じTask行を保持 | 1 Claimまたは1 Held Lease | 既存状態は副作用なし拒否。Unique violationは制約違反として再読込し、無制限Retryしない |
| Task Group受領 | `READ COMMITTED` | Group行、子Task行をID順、Reservation対象Repository | 全子TaskのAssignment／Claim／Reservation | 一子でも競合なら全体Rollback。Deadlock／serialization failureを本番実装でRetryする場合は上限と同一入力再照合を別Ticketで定義する |
| Operation登録 | `READ COMMITTED` | `command_outbox`のOperation unique index | Command 1件 | 同一DigestはReplay、異DigestはMismatch。Unique制約を回避するための無条件Retryはしない |
| Event受領 | `READ COMMITTED` | 対象Task行、既存Event Sequenceを照合 | 期待Sequenceだけを1件保存。`DONE`は同Transaction内で遷移 | 逆順／stale／異Digestは拒否。DONE後の旧EventもTaskを変更しない |
| Snapshot／Map | `READ COMMITTED` | 対象Task行、Remote Repositoryを`FOR SHARE` | Map VersionとVerification Evidenceを一緒に保存 | Remote／Snapshot不一致はRollback。Mapだけ、Evidenceだけを残さない |

Transactionは外部通信、Git、AI CLI、重い解析を含めない。`pg_sleep`は競合試験が二つのClientで待機することを再現するFixture内だけで使う。

## Test対応表

`tests/integration/awop-13-05-concurrency-identity/concurrency-identity.test.ts` は次を検証する。

1. 二つのClientが同じTaskをClaimし、Claim／Reservationを各1件だけ作る。続けて同じClaimのLease競合を行い、Held Leaseを1件だけ作る。
2. 二つのClientが同じTask Groupを受領し、勝者だけがGroup Assignment 1件、全子Task Claim 2件、Reservation 2件を作る。
3. 同じOperationの並行登録がAccepted／Replayになり、異なるDigestがMismatchとなる。逆順Eventは`DONE`へ遷移させず、正しいSequenceだけがDONEへ遷移し、再送／stale Eventで二重変更しない。
4. Snapshot／Commit／Remote／Mapの同一IdentityをAccepted／Replayとし、CommitまたはRemoteの不一致を拒否してMap／Evidenceの件数を増やさない。

通常実行（接続なし）:

```sh
npm run db:validate
npm run spike:awop-13-05-concurrency-identity
```

専用DB Evidenceを取得する場合は、承認済みのローカルSecret注入機構で`RUN_DATABASE_INTEGRATION=1`と`TEST_DATABASE_URL`を設定し、必要なら既存の専用DB reset手順を先に実行する。Secret値をShell履歴、文書、Test出力へ記録しない。

## 結論の扱い

実DBで全Testが成功した場合、短い`READ COMMITTED` Transaction、行ロック、既存Unique／partial Unique制約、Operation Identityの組み合わせで、このSpikeの競合・重複・stale・内容同一性境界が成立したと判定する。ただし、これは本番Controllerの全状態遷移やRelease Gateの合格を意味しない。

実DBが利用できない場合は、通常TestのSkipと静的検証だけをEvidenceとし、Acceptanceの実DB実測を未確認としてCoordinatorへ返す。SQLite、擬似成功、共有DBの結果で代替しない。
