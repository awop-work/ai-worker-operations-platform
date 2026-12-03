# AWOP-09-08-R11 RustのArtifact登録失敗後の補償

- Worker: Coordinator
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T14:40:05Z

## 実行結果

本体を書いた後に登録が失敗した場合は、失敗したTransactionを終えてから現在の世代、Project、保存時の所有記録とMetadataを再照合する。元の所有記録が現在も一致し、対応するMetadataがない場合だけ、本体のdigestとサイズを確認して取り除く。コミット済みの本体は保持する。

旧版に合わせて、即時の補償が完了した場合は所有記録をCOMPLETEDに更新する。削除を確認できない場合は、追跡可能なDELETE_FAILEDとして保存し、通常の復旧経路に引き継ぐ。

## 変更Path

- `crates/awop-control-plane/src/runner_artifact_ingress.rs`
- `crates/awop-control-plane/src/artifact_recovery.rs`

## 検証

- Control Plane `3dc0c73` の作業ツリーで、対象単体試験1件成功。
- 既存ローカルPostgreSQLの隔離DBで、80件のMigrationを適用・照合した。実DB試験1件で、rollback後の本体除去と監査行なし、Metadataをコミット済みの場合の本体保持、不一致の本体保持とDELETE_FAILED・監査記録を確認した。
- 対象ファイルのRust整形と `git diff --check` は成功した。

## Follow-up

- 公開HTTP経由での登録失敗、実際のcommit応答喪失と再送を確認する。修正を含む版の配布検証が残る。
