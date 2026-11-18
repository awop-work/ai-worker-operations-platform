# remaining-error-alias-review-20261117 実行Summary

- Task: remaining-error-alias-review-20261117
- Worker: slot-1
- Attempt: a9789b6a-81f4-4d87-b0ef-6ea4c420dc62
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-17T08:44:36.880Z

## 実行結果

指定された内部エイリアスは、確認した利用範囲では4グループとも整理可能です。文字列値、エラー分類、ログのスキーマバージョンは維持する必要があります。ファイルの変更やテスト実行はしていません。

## 変更Path

- なし

## 検証

- 指定された src、tests、requirements の参照検索と定義・利用経路の読み取り: 完了。テストは契約の制約に従い実行していません。

## Findings

- 報告（未検証）: 【提案：Map Change Approval】src/control-server/analysis/map-change-approval-contract.ts:54 の4つは、それぞれ MAP_CHANGE_APPROVAL_MAP_VERSION_CONFLICT_CODE、MAP_CHANGE_APPROVAL_REMOTE_COMMIT_MISMATCH_CODE、MAP_CHANGE_APPROVAL_NODE_MERGE_UNCONFIRMED_CODE、MAP_CHANGE_APPROVAL_NODE_SPLIT_UNCONFIRMED_CODE の別名です。src と tests 内では定義と map-change-approval-evaluation.ts:52、map-change-approval.ts:33 の再export以外に旧名の参照はありません。3ファイルから旧名だけを削除できます。既存の tests/unit/awop-08-09-c0-map-change-approval.test.ts は統合・分割未確定と remote mismatch の正規コードを検証し、tests/integration/awop-08-09-c1-map-domain-e2e.test.ts は remote mismatch を検証します。requirements/08-maps.md:110 の承認条件と各エラー値を変えないことが前提です。
- 報告（未検証）: 【提案：Command Outbox】src/control-server/persistence/command-outbox/command-outbox-repository-contract.ts:18 の COMMAND_OUTBOX_REPOSITORY_PAYLOAD_MISMATCH_CODE は IDENTITY_CONFLICT_CODE と同一値で、src/control-server/runner-transport/task-transport.ts:144 と :310 で再exportされる以外に参照がありません。両ファイルから旧名を除去できます。正規の COMMAND_OUTBOX_REPOSITORY_IDENTITY_CONFLICT_CODE とその分類は保持します。tests/unit/awop-09-02-C0-durable-command-outbox.test.ts:241 および対応する integration test は identity conflict を検証しています。別契約である COMMAND_REPLAY_PAYLOAD_MISMATCH_CODE は対象外です。
- 報告（未検証）: 【提案：Remote Cancel Target Binding】src/control-server/persistence/remote-cancel-target-binding-repository-contract.ts:17 の8定数は workflow/finalizer/remote-cancel-target-binding-contract.ts が所有する同名から REPOSITORY_ を除いたコードの別名です。contract の8定義と不要になった import を削除し、repository-input.ts、repository-storage.ts、repository.ts と tests/unit・tests/integration の awop-07-12-r2-remote-target-binding.test.ts の利用を正規コードへ置き換えられます。repository.ts:385 の wildcard export から旧名も消えます。既存テストは duplicate、not found、source mismatch・missing・stale、target conflict を検証します。値を維持し、transaction・retry・認可処理を変更しないことが条件です。独自値を持つ REPOSITORY_UNAVAILABLE_CODE と REPOSITORY_INVARIANT_CODE は repository 固有の分類として残します。
- 報告（未検証）: 【提案：ログ】src/shared/structured-logging.ts:9 の LOG_SCHEMA_VERSION は同ファイルの STRUCTURED_LOG_SCHEMA_VERSION の別名で、利用は tests/unit/structured-logging.test.ts:5、:31 のみです。2ファイルで旧名を除去し、テストを正規名に変更できます。structured log の生成・検証が使うバージョン値は維持します。他の独立したスキーマや永続データのバージョンを統合する根拠にはなりません。
- 報告（未検証）: 【未確認】検索は指定された Control Plane の src・tests に限定しました。対象外のリポジトリ、外部利用者、動的な参照やリリース時の利用は確認していません。package.json で @awop/protocol は固定されており、Protocol の公開exportは調査・削除対象に含めていません。実施時には変更後の型検査と上記の対象テスト、必要な専用DB integration test を確認してください。

## Follow-up

- なし
