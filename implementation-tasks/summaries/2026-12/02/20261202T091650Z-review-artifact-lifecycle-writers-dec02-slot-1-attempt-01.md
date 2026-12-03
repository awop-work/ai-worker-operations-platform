# review-artifact-lifecycle-writers-dec02 実行Summary

- Task: review-artifact-lifecycle-writers-dec02
- Worker: slot-1
- Attempt: f79f3f53-8a0b-4dd3-835b-0497eb323675
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T09:16:50.494Z

## 実行結果

固定版のRunnerからの自動Artifact登録と失敗後の回収について、既存の実測結果と両版の主要な実装経路を照合した。指定3ファイルの全公開操作と製品呼出元の対応付けは完了していないため、新規の移植漏れの有無は確定できない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit}; git rev-parse --verify 81a55d6^{commit}: 両固定commitを確認。読み取り専用のgit show/git grepと指定資料の閲覧を実施。テストの再実行はしていない。

## Findings

- 報告（未検証）: 既存実測で確定した差: [artifact-compensation.tsv]([local path omitted] 1件、本体あり、ARTIFACT_SHARED。DB障害注入後は旧版409・COMPLETED・本体なし、Rust版503・STAGING・本体ありで、Rustのworker再起動後にCOMPLETED・本体なしとなる。これは資料に既記載の差であり、新規発見ではない。
- 報告（未検証）: 原典による対応: 旧 `26d9455:src/control-server/persistence/artifact-lifecycle/storage.ts:116` はTask・ExecutionのProject範囲とQuotaを確認し、STAGING所有権を確保したうえで暗号化本体とMetadataを保存し、同一Transaction内でCOMMITTEDにする。旧製品呼出元 `26d9455:src/control-server/runner-transport/task-transport.ts:1653` はストレージ設定時にTransaction結合Repositoryを使い、外側のTransaction失敗時にも補償する。Rust `81a55d6:crates/awop-control-plane/src/runner_artifact_ingress.rs:265` は認可・Quota確認、STAGINGの確定、再認可、ファイル保存、Metadata・Audit・COMMITTEDの確定を行う。既存試験が確認した範囲は上記の正常系とDB障害条件に限る。
- 報告（未検証）: 原典による再走査条件: Rust `81a55d6:crates/awop-control-plane/src/artifact_recovery.rs:12` は1分経過したSTAGINGと期限到来した対象PENDING／DELETE_FAILEDを候補にし、現在のRestore Generation、Project存在、Project削除回収中でないことを確認する。Metadataが一致するSTAGINGはCOMMITTEDとし、Metadataがない場合は予定化後に一致する本体を削除し、成功または失敗と監査を保存する。`81a55d6:crates/awop-control-plane/src/main.rs:175` ではストレージ設定と起動条件によりworkerが組み込まれる。各条件の実行結果や保存効果は、引用した既存試験だけでは網羅されない。
- 報告（未検証）: 旧 `26d9455:src/control-server/persistence/artifact-repository.ts:115` はcreate、readMetadata、readBody、read、補償、削除と回収操作を公開する。旧 `storage.ts:219` の本体読取は復号後にサイズとDigestを検証する。旧 `persistence.ts:64` はProject・Artifact・回収行のロック、Task／Execution範囲、Quota、Metadata／回収行の読取・更新を担い、`cleanup-state.ts:39` は状態、入力検証、回収・監査データの構築を担う。これらの個々の呼出元とRust側の対応を全件確定するには追加調査が必要。
- 報告（未検証）: 要件 [requirements/09-interface-and-artifacts.md]([local path omitted] は構造化Artifactと添付のQuota、保持・削除・失敗時再試行、暗号化を規定する。指定されたDB操作監査資料は同名テーブルへのSQLの存在だけで保存値やタイミングの同等性を証明できないとしている。

## Follow-up

- 旧Artifact共有・読取・保持・回収の全製品呼出元を追跡し、指定3ファイルの各公開操作をRustの実行経路と既存検証に対応付ける。
- 特に失敗後の再走査で、Metadata不一致、削除失敗、旧Restore Generation、Project削除中、ロック競合とworker無効時の保存効果を、既存結果または原典に基づいて判定する。
