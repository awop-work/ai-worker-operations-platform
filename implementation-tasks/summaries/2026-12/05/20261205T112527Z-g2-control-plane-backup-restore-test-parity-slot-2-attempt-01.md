# g2-control-plane-backup-restore-test-parity 実行Summary

- Task: g2-control-plane-backup-restore-test-parity
- Worker: slot-2
- Attempt: 69a936d0-5dcc-4198-bd92-1c00afcfa864
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-05T11:25:27.692Z

## 実行結果

旧テスト11件を現行Rust実装・テストに照合した。オフライン整合性テスト1件は成功したが、DB依存の挙動と一部の旧テスト条件は実行証拠がなく、パリティは未確認。

## 変更Path

- なし

## 検証

- cargo test --locked --offline -p awop-control-plane --lib backup_integrity::tests: 終了コード0。ただしフィルター不一致で0件実行、189件除外。成功したテストの証拠にはならない。
- cargo test --locked --offline -p awop-control-plane --lib reports_database_and_each_corrupt_artifact_without_restoring: 1件成功、0件失敗、0件ignored、188件除外。破損DBと破損Artifactの検出を確認。
- git diff --check: 終了コード0。

## Findings

- 報告（未検証）: 出典: Control Plane HEAD 3dc0c73554354d78095da29ef63d72f339b6bad8、spec HEAD 1b4d7967a89e55a57ed8a07c58ef19822430d8a9、rustc 1.99.1。既存の未コミット差分にはCargo.lock、crates/awop-control-plane/Cargo.toml、backup_local_test.rsが含まれるため、実行結果はHEAD単体ではなく現在の作業ツリーに対応する。Cargo.lock SHA-256 fddaa37a6d5845f3c92909a51cad6bb5394e5e5c5971de3846c9083b7793b3a6、backup_integrity.rs SHA-256 478b22cb3e1d684d7ef23e610b0e86bc70290da9bf1b777efa879035486c2f0f。
- 報告（未検証）: 旧backupテスト140行: backup_schedule.rs:51-60はcapture成功後に保持処理へ進み、backup.rs:103-108は失敗時の削除候補を空にする。backup.rs:158のユニットテストは計画を検証するが、今回未実行。実際の失敗したscheduled captureと削除なしのDB検証は未実行。
- 報告（未検証）: 旧backupテスト168行: backup_integrity.rs:40-44、99-105がDB checksum不一致とArtifact欠落を検出する。今回成功したテストはDBとArtifactの破損を検証したが、Artifact欠落との同時検出は未検証。
- 報告（未検証）: 旧backupテスト190行: backup_integrity.rs:116-151が保持世代を検査して失敗IDを返す。backup_generation.rs:383-457にDB上の破損世代と結果のテストがあるが、ignoredで今回未実行。今回成功した純粋テストは個別レコードの破損検出まで。
- 報告（未検証）: 旧backupテスト212行: backup_generation.rs:114-124は削除記録を生成し、backup_local_test.rs:188-232は復元後に削除済みArtifactが存在しないことを検証するDBテスト。ただし実行されておらず、削除記録の再適用がArtifact提供より先であることを明示的に検証する証拠は対象範囲内で確認できない。
- 報告（未検証）: 旧backupテスト243行: backup_local_test.rs:157-187は不正バージョンや改ざん時にDB適用前で失敗するDBテストだが未実行。DB復元失敗、削除操作失敗、別project拒否の各条件と提供停止の対応は対象範囲内で実行証拠なし。旧エラーメッセージの違いは挙動差と断定しない。
- 報告（未検証）: 旧backupテスト328行: backup_generation.rs:427-444に未承認拒否、別鍵、暗号化payload復号のDBテストがあるが未実行。不正dataScope、非手動復元拒否、改ざんされた直列化データ拒否は対象範囲内で同等の実行証拠なし。外部S3には接続していない。
- 報告（未検証）: 旧backupテスト430行: backup.rs:114-115の12時間境界とbackup.rs:185-188のテストが対応するが今回未実行。旧APIの次回予定時刻と不正文字列入力の検証は、この整数時刻APIとは形が異なり同等の証拠なし。
- 報告（未検証）: 旧backupテスト454行: backup_schedule.rs:55-60、114-120では保存と削除を同じtransactionで行い削除失敗を返す。旧テストの削除失敗を注入して保持世代が変わらないことのDB実行証拠はない。返却形式やエラー文言の相違は実際の保持挙動とは区別する。
- 報告（未検証）: 旧restoreテスト11行: WAITINGおよび古いINVALIDATED世代の再開判定について、指定されたRustファイル内で対応する判定・全入力のテストを確認できず未検証。
- 報告（未検証）: 旧restoreテスト106行: restore.rs:146-233は旧ExecutionをINVALIDATEDにし、IN_PROGRESSのTaskをRUNNER_RECONNECT WAITINGに移して履歴を追加する。restore_database.rs:8-113にDBテストがあるがignoredで未実行。時刻、version、全waitingInfoの旧assertionを網羅する実行証拠はない。
- 報告（未検証）: 旧restoreテスト158行: restore.rs:184-195は有効な既存WAITING情報を変更せず旧Executionを失効させる。既存WAITING理由、Task version、履歴不追加とExecutionのversion・時刻を確認するDB実行証拠はない。
- 報告（未検証）: restore_database.rs:8-9とbackup_generation.rs:383-384は隔離PostgreSQL fixtureが必要なignoredテスト。backup_local_test.rs:211-219には旧Browser SessionのREVOKED確認があるが、実際の再ログイン成功の証拠ではない。提供された範囲には、これらと同一ソースの過去の実行結果・件数はない。baseline.jsonのm0-acceptedやLinuxの8ケースは、この11件のDB実行証拠ではない。
- 報告（未検証）: 追跡ファイルは編集していない。指定Cargoコマンドは既定のtargetディレクトリでコンパイルを行ったため、既存のビルド出力が更新された可能性があり、保存状態は検証できていない。

## Follow-up

- 同一ソースと実行件数を特定できる過去のDBテスト結果を提供するか、別途許可された隔離fixtureで未検証条件を実行する。
- 再開判定、削除再適用順序、復元・削除失敗時の提供停止、別project拒否、外部準備条件および保持削除失敗について、対象範囲外の対応実装とテストを確認する。
