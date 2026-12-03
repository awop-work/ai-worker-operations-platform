# c8-c9-operating-paths-v7 実行Summary

- Task: c8-c9-operating-paths-v7
- Worker: slot-2
- Attempt: bfd43baa-57f3-4be7-b404-3916cd57c0c9
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T05:54:13.203Z

## 実行結果

既存証拠と原典を読み取り専用で照合し、監査読取り、バックアップ保持、プロジェクト削除、メンバー削除、通常起動について結果を整理した。指定された「C8の12旧ソース」の明示的な一覧を特定できず、全12件の網羅と一部機能の同等性は確認できていない。

## 変更Path

- なし

## 検証

- 読取専用の rg、awk、sed、cat による原典・既存証拠の照合: 実施。契約に従い、試験、環境構築、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 【監査一覧・詳細】旧入口は src/app/api/projects/[projectId]/audit/route.ts、route-implementation.ts と、その [auditEventId] 配下の同名2ファイル。旧クエリは src/control-server/audit/audit-event-query.ts、契約は audit-event-contract.ts、Rust入口は crates/awop-control-plane/src/browser_audit.rs:322,349。docs/migrations/rust/2026-11-30-parity/project-read-access.md によると、旧標準起動では監査読取り未接続で503、Rustは有効な所属者に200、その他に403だった。旧読取りを別途接続した75条件では通常のフィルタ・順序は比較範囲で一致したが、空 safeMetadata、ミリ秒未満の開始時刻、不正日付の扱いに差がある。未承認依頼など履歴種別ごとの可視性は未照合。
- 報告（未検証）: 【監査記録】旧 src/control-server/audit/audit-event-ingress.ts、src/control-server/persistence/audit-context.ts、audit-event-store.ts と Rust browser_audit.rs および artifact_recovery.rs に関連処理がある。source-behavior-index.tsv は保存操作の対応を記録するが、文字列やSQL操作の一致だけでは通常の各監査発生経路の同等性を証明できない。発生元ごとの記録内容と認可失効時の動作は本調査では未完。
- 報告（未検証）: 【バックアップ保持】旧 src/control-server/backup/backup-retention.ts:257,282,296,335 と Rust crates/awop-control-plane/src/backup.rs:114 を対応づけた既存 backup-retention-comparisons.tsv では、保持計画と実行時期の198条件が一致する。source-symbol-uses.tsv によると旧定期実行関数の直接呼出しは試験から確認され、通常製品入口からの呼出しは示されていない。世代の完全性確認、削除実行と通常起動からの接続は、この計画比較だけでは同等と判定できない。
- 報告（未検証）: 【プロジェクト削除】旧 src/control-server/project-access/project-deletion.ts と src/control-server/persistence/project-deletion-repository.ts、Rust crates/awop-control-plane/src/project_deletion.rs を比較した project-deletion-rows.md では、83表の対象・順序を照合し、空プロジェクトは削除台帳を設定したRustと旧版の双方で200となった。判断回答が存在すると両版とも外部キー違反で削除に失敗する。台帳未設定では旧200・Rust503の実測があり、RustのDBコミット後の台帳確定失敗は未注入。
- 報告（未検証）: 【メンバー削除】旧 src/control-server/project-access/project-member-removal.ts:208 は自身の削除を拒否し、membership leaveへ版・対象・監査情報を渡す。Rust crates/awop-control-plane/src/browser_member_removal.rs:268 は認可、自己削除、プロジェクト版、対象者名・版、最後の管理者を確認してトランザクション内で削除する。両版の全副作用・競合・応答の既存対比は確認できず、同等性は未判定。関連する旧GET入口 src/app/api/projects/[projectId]/members/removal-snapshots/route.ts と Rust browser_members.rs:147 の登録は source-behavior-index.tsv に記載されているが、登録だけで挙動の一致とは判断できない。
- 報告（未検証）: 【C9通常起動】旧 src/instrumentation.ts:436 はNode実行時にproduction ownerを構築・開始し、依存を公開して終了処理を登録する。Rust crates/awop-control-plane/src/main.rs:28,286,337,360 は待受、ワーカー起動、HTTP提供を行う。既存 workflow-recovery-polling.md を参照する all-findings.md:51 には、旧100ms設定がRustでは反映されず処理後5秒待つ差が記録されている。起動・停止の全依存と失敗時挙動の一対一の比較は未完。
- 報告（未検証）: 【保持の対象範囲】C8には src/control-server/persistence/artifact-lifecycle/retention.ts も存在し、Rust artifact_retention.rs:265,356 が索引に挙がる。バックアップ保持の198条件はArtifact保持の同等性を示さず、Artifact保持の通常経路と実測は本調査では未照合。

## Follow-up

- 対象とするC8の旧ソース12件の一覧または選定基準を提示し、未照合の監査記録、Artifact保持、メンバー削除の副作用とC9起動・停止を既存証拠と原典で確認する。
