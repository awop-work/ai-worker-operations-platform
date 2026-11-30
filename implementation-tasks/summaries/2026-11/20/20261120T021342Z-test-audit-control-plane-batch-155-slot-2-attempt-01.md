# test-audit-control-plane-batch-155 実行Summary

- Task: test-audit-control-plane-batch-155
- Worker: slot-2
- Attempt: 89a8b7b2-8726-4ef7-9bce-1fcbb1dabf2d
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:13:42.093Z

## 実行結果

読み取り専用の静的監査。対象は8個の静的 test 宣言、想定ランタイム8ケース。ループやデータ駆動の test 登録はなく、展開パラメータもない。主分類は A:8、B:0、C:0、D:0、E:0、F:0、U:0。Aはケース単位の判定であり、ケース内の全アサーションが固有という意味ではない。実行状態とテスト価値は独立して重なり得る。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト全体、package.json、CI workflow、test tsconfig、compiled-test runner、database gate filter、関連要件・Ticket・比較integration: 8宣言と各アサーション、想定CI実行経路を確認。テスト実行・外部接続・ファイル変更なし。

## Findings

- 報告（未検証）: 対象パスの各行番号は tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts を指す。現行要件は requirements/13-decisions.md:93 と requirements/13-decisions.md:99、implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-03-R6-b04-r2-backup-cadence-retention.md:55 にある12時間・5成功世代の改訂版を採用する。古いC1 Ticketの3世代・24時間は改訂前。
- 報告（未検証）: A — tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:140、a failed scheduled generation preserves all five successes and performs no deletion: 生成例外時のFAILED、理由、最終成功ID g5、成功5件、削除呼出し0を確認。失敗時保持は requirements/13-decisions.md:99 の回復契約。tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts:216 は同じ生成失敗と無削除を検知するが、preservedLastSuccessfulGenerationIdとplanの成功件数は確認しないためケース全体をBとはしない。
- 報告（未検証）: A — tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:168、integrity verification detects a missing artifact and a changed DB dump checksum: 不正DB bytesと空Artifact観測を同時入力し、失敗とDB_SNAPSHOT_CHECKSUM_MISMATCH・ARTIFACT_MISSINGの両方を検出。欠落と壊れたDB dumpの検出は implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-03-C1-backup-retention-integrity.md:17 の対象。各欠陥を単独で試すケースではない。
- 報告（未検証）: A — tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:190、periodic integrity inspection reports a corrupt retained generation: 読込み観測のArtifact本体を破損させ、inspection全体の失敗、失敗世代g1、ARTIFACT_CHECKSUM_MISMATCHを確認。定期検査の契約は implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-03-C1-backup-retention-integrity.md:25。
- 報告（未検証）: A — tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:212、deletion records are replayed before any artifact is provided: DB復元→削除記録再適用→Artifact提供の順序と返却IDを検査。順序は機密削除データの復活を防ぐ要求であり単なるmock順序ではない（requirements/13-decisions.md:99）。tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts:279 は同順序と全body bytesを検証するが、本ケースの返却ID配列は検証しない。部分的重複はあるがケース全体の同等性は未確認。
- 報告（未検証）: A — tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:243、restore failures stop before Artifact provision and reject a wrong project: DB復元失敗で削除・提供なし、削除失敗で提供なし、別Project拒否の3境界を1ケースで検査。安全な復旧とProject分離に関わる。別Projectの場合に副作用が発生しないことまでは呼出し数で確認していない。
- 報告（未検証）: A — tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:328、automatic restore is rejected and external preparation requires exact approval: 自動復元拒否、未承認と不一致dataScope拒否、承認時の東京region・scope・AES-256-GCM、復号後DB/Artifact bytes、改ざんpayloadのデシリアライズ拒否を確認。手動復元と個別外部承認は requirements/13-decisions.md:99、implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-03-C1-backup-retention-integrity.md:25 に根拠。部分的に他テストと重複し得るが、この複合ケース全体を代替する同一境界・故障の証拠は未確認。実S3送信は検証しない。
- 報告（未検証）: A — tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:430、backup cadence becomes due at twelve hours and exposes the next due time: 不正入力拒否、12時間の1ms前・ちょうど・1ms後のdue、次回due時刻を検査。12時間境界は implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-03-R6-b04-r2-backup-cadence-retention.md:55 の明示AC。
- 報告（未検証）: A — tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:454、retention deletion failure never rewrites the retained generations: 削除関数の例外時にFAILED、失敗code、削除済みID空、保持計画g6〜g2を検査。削除失敗時の復旧・失敗報告に価値がある。ただしタイトルとは異なり、実ストアや入力世代が書き換えられなかったこと自体は検証していない。
- 報告（未検証）: CI静的経路: .github/workflows/ci.yml:33 のregular check→package.json:52 のcheck→package.json:45 のtest:run:regular。tsconfig.control-plane-tests.json:69 は対象を含み、scripts/quality/run-compiled-tests.ts:44 と :119 がコンパイル済み .test.js を収集しnode --testへ渡す。scripts/quality/database-gate-test-paths.ts:11 と :126 の除外は integration パスのみのため本unitファイルは除外されない。test自体にskipや条件付き登録はない。これはCIで実際に成功・実行された証拠ではなく、先行buildやcheckが成功した場合の実行経路である。
- 報告（未検証）: 基準commit 926772ffe2e8b13644de942190671860012db6c7 は依頼側の申告。提供された開始時git状態は短縮値926772fと整合するが、現時点のHEADや後続変更の有無は独立に確認していない。

## Follow-up

- なし
