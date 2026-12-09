# g2-backup-restore-remaining-evidence-review 実行Summary

- Task: g2-backup-restore-remaining-evidence-review
- Worker: slot-1
- Attempt: 93bad7ba-644b-4a85-ab75-ac2282c63bd1
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-06T02:20:46.091Z

## 実行結果

旧11ケースと後続の実測記録を照合した。実際の動作差は対象範囲の証拠からは確定しない。残るのは復元前後の一部条件、再開判定、外部送信準備の条件とAPI表現の差である。後続Summaryが証明する条件は再実行対象から除外した。再開判定の対応実装は指定読取範囲内で特定できないため、完全な判定は保留する。

## 変更Path

- なし

## 検証

- 指定された旧テスト、Rustソース、要件および実測Summaryの読み取り照合: 実施。新しいバックアップ・復元、DB接続、外部接続、テスト実行は行っていない。

## Findings

- 報告（未検証）: 確認済み: 旧backupテスト140、168、190、454行は、後続Summaryによりそれぞれ取得・削除失敗時の5世代維持、DB破損とArtifact欠落の同時検出、保存世代の破損検査、削除失敗のロールバックが確認された。根拠はAWOP-10-03-R6の15:06:05 Summary、AWOP-10-03-C1の15:44:54 Summary、およびcrates/awop-control-plane/src/backup_generation.rs、backup_integrity.rs。これらと同一条件の再実行は不要。
- 報告（未検証）: 旧backupテスト212行: 削除済みArtifactが復元先に現れないことはAWOP-10-03-R2の12:32:53および12:59:16 Summaryで確認済み。backup_local.rs:252-291はProject削除の再適用後にArtifactを書き込み、新規volumeへの復元を行う。ただし旧テストのdeleteArtifact呼び出しがprovideArtifactに先行するイベント順序そのものは実測されておらず、新規volumeで削除済み本文を作らない方式と要件上の削除記録再適用の対応を確認する必要がある。現時点で動作不良とは断定しない。
- 報告（未検証）: 旧backupテスト243行: backup_local.rs:232-253、backup_import.rs:64-87を対応箇所とする。世代不一致・改ざん拒否、削除台帳接続失敗は後続のAWOP-10-03-R2 Summaryで確認済み。一方、DBアーカイブ適用自体の失敗、削除再適用処理自体の失敗、別Project指定の復元拒否について、Artifact提供前に停止する同等の実測証拠は提示されていない。
- 報告（未検証）: 旧backupテスト328行: backup_generation.rs:431-463、backup_import.rs:155-175、backup_local.rs:188-222、bin/awop_db/backup_cli.rs:132-223が関連する。暗号化ファイルの正常復元と改ざん拒否はAWOP-10-03-R2の12:59:16 Summaryで確認済み。外部準備時の不正dataScope拒否、および旧APIのmanual=falseに相当する非手動復元の拒否は、指定された実測記録だけでは未確定。CLIの運用者による手動入口と旧APIの真偽値検査は形が異なるため、差を直ちに不具合とは扱わない。
- 報告（未検証）: 旧restoreテスト11行: crates/awop-control-plane/src/restore.rsは復元時の失効処理を示すが、WAITING、古い世代のINVALIDATED、同世代、世代不明などの再開判定について、指定範囲内に対応実装と全入力の実測証拠を確認できない。restore_database.rsの復元処理成功は、この再開判定の証明にはならない。
- 報告（未検証）: 旧restoreテスト106行: restore.rs:146-233とtests/restore_database.rs:131-184が対応する。AWOP-10-04-C1の11:45:00 SummaryはRUNNER_RECONNECTへの移行、旧Execution失効、履歴追加を確認した。ただし当該DB試験のassertionはwaitingInfoのreasonと履歴の状態遷移が中心で、旧テストが確認するwaitingInfo全項目、実行中Taskのversion、対象ExecutionのversionとfinishedAtを同じ条件で網羅した証拠ではない。
- 報告（未検証）: 旧restoreテスト158行: tests/restore_database.rs:85-154とAWOP-10-04-C1の11:45:00 Summaryは、既存WAITING情報、Task version・更新時刻・履歴の維持と、旧Executionのversion増加・終了時刻を確認しており、旧ケースの残条件には含めない。ブラウザ再認証も15:06:05 SummaryでHTTPルートと合成OAuth本人確認を使って確認済みであり、実ブラウザや外部GitHubでの確認とは区別する。
- 報告（未検証）: 旧backupテスト430行: backup.rs:114-115、185-188の12時間境界は11:26:38 Summaryの局所試験で確認済み。旧APIの次回予定時刻の返却と不正文字列拒否は整数時刻を受けるRust APIと形が異なり、同等の公開契約が必要かは指定範囲では未確定。旧エラー文言やログ文言の差は修正対象にしない。
- 報告（未検証）: 今回対象外のS3: 旧backupテスト328行の外部保存先への実送信、AWS側設定や外部OAuth、VPS配布は実測していない。S3に接続せず検査できる不正dataScope等の局所条件とは区別する。

## Follow-up

- 同一の専用PostgreSQL上で、旧backupテスト243行のDB適用失敗・削除再適用失敗・別Project拒否と提供停止、および旧restoreテスト106行の未確認フィールドをまとめて確認する。212行の削除記録とArtifact提供順序は、新規volume方式に対する要件適合を先に明確化する。
- 旧restoreテスト11行の再開判定の所有実装・テストを対象範囲に追加して照合する。旧backupテスト328行の不正dataScopeと非手動入口、および430行の次回予定時刻の契約要否を、S3接続なしで確認する。
