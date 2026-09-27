# AWOP-10-06-C0: Rollback判断とMigration前Backup

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[11](../../../requirements/11-release-plan.md) 19.5
- 対応AC：Release Readiness
- 親チケット：AWOP-10-06
- 依存：AWOP-10-02

## 目的

Application RollbackとDB復旧の判断条件を分離し、非互換Migration前のBackupと停止手順を固定する。

## 2026-09-25 契約確定

現行のMigration復旧手順、AWOP-10-03のBackup世代／Checksum／Retention、`backup-restore.ts`の手動Restore／Restore Generation境界を確認し、Rollback判断を次で固定する。運用時の入口判断は `docs/dev/rollback-recovery-decision.md` を正本とし、停止継続／Application Rollback／Forward修正／Backup Restoreの4分岐で扱う。

### Rollback判断

| 状況 | Application | DB／Schema | 判断 |
| --- | --- | --- | --- |
| Migration適用前に設定・Build・起動準備で失敗 | 直前Releaseを維持 | 変更しない | DB Restoreは行わず、失敗を修正して再実行する |
| 直前Releaseと互換なExpand Migration適用後に新Applicationの起動・Healthで失敗 | 互換性を再確認したうえで直前Releaseへ戻せる | 適用済みforward Schemaを維持 | Application Rollbackだけを行い、Schemaを逆Migrationしない |
| 非互換Migrationの適用前 | 公開切替へ進まない | Migration前Backupを取得・検証するまで変更しない | Backup成功をGateにする |
| 非互換Migrationが一部または全部適用され、直前Releaseとの互換性がない | 直前Releaseを自動起動しない | 状態を確認し、必要なら前進補正または検証済みBackupから手動Restore | 外部書込みを止めたまま復旧判断する |
| Migration結果またはDB状態が不明 | Release成功扱いにしない | 推測で`resolve --applied`／`rolled-back`やResetを実行しない | Read-only確認とReviewer確認まで停止する |

保証するRollback先は**直前の検証済みRelease Candidateだけ**とし、任意Version間の無停止Downgradeは保証しない。

### 非互換Migration前Backup Gate

非互換Migrationへ進む前に、AWOP-10-03の既存Backup境界を利用して次を満たすBackup世代を確保する。

- DB SnapshotとArtifactを同じ整合点の一世代としてCaptureしている。
- Backup世代が`SUCCEEDED`かつIntegrity／Verificationを通過し、Restore Candidateとして扱える。
- DB Snapshot、Artifact Payload、Checksum、削除記録が揃い、不完全世代やSynthetic世代ではない。
- Backup Generation ID、対象Release、Migration名／Version、取得結果を安全なEvidenceへ記録する。
- Backup失敗時は既存の最終成功世代を削除せず、非互換Migrationへ進まない。

外部S3への新規UploadやResource作成を本Ticketの前提にしない。既存AWOP-10-03の承認境界を利用し、外部操作が必要な場合はB-07とは別の個別明示承認を必要とする。

### 入口判断の優先順

障害時は原因分類より先に、新規Executionと外部書込みを停止する。その後、次の順序で判断する。

1. DB／Migration状態を安全に確認できるか。不明なら停止継続する。
2. 現Schemaと対象Application／直前の検証済みReleaseの互換性を確認する。不明なら停止継続する。
3. Schema互換でApplicationだけの問題なら、直前の検証済みReleaseへApplication Rollbackする。DB／Schemaは戻さない。
4. Schema非互換でもDB状態が既知で、Dataを保持したまま新しいforward変更だけで整合できるならForward修正する。
5. Forward修正だけでは安全に戻せず、検証済みRestore CandidateへDataを戻す必要がある場合だけBackup Restoreを選ぶ。
6. Restore Candidate不成立、Integrity失敗、復元影響不明では停止継続する。

Application Rollbackは「旧Versionだから安全」という理由では選ばない。Forward修正では適用済みMigrationを編集・削除・Resetしない。Backup Restoreを選んだ場合は `docs/dev/control-plane-recovery.md` へ移る。

### DB Restore境界

DB Restoreが必要な場合は、既存`backup-restore.ts`のoperator-initiatedな手動Restoreを利用する。Restore成功時は既存実装どおり新しいRestore Generationを発行し、復元前のApplication Session、Runner Session、Execution、Lease、Queue、未完了Command等を失効／WAITING化する。

したがって、Application RollbackとDB Restoreは同じ操作として自動実行しない。Schema互換ならApplicationだけを直前Releaseへ戻し、DB Restoreが必要な場合だけ別の復旧操作として実施する。

### 停止条件

非互換Migration後の状態不明、Backup不成立、SchemaとApplicationの互換性不明、Restore Integrity失敗のいずれかでは、新しい外部書込みとRelease成功確定を停止する。Data Model差異を隠す変換層や、旧Applicationを無条件に起動して見かけ上復旧させる処理は追加しない。

## 対象

- [ ] Application／DB復旧判断を分ける
- [ ] 停止継続／Application Rollback／Forward修正／Backup Restoreの入口判断を一意にする
- [ ] 非互換Migration前Backupを要求する
- [ ] 停止手順を定義する

## 受け入れ条件

- [ ] 直前Release Candidateへ戻る前提を明示する
- [ ] 任意Version無停止Downgradeを保証しない
- [ ] Migration障害時にData Model差異を隠さない
- [ ] DB／Migration状態またはSchema互換性が不明な場合に自動Rollback／Restoreへ進まない

## 検証

- [ ] Rollback判断Unit Test
