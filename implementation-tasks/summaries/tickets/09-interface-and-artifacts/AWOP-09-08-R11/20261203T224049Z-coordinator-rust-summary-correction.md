# AWOP-09-08-R11 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／Artifact登録の失敗後に行う補償の訂正
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T22:40:49Z

## 実行結果

Artifact登録が失敗した後、現在の復元世代、Project、保存時の所有記録とMetadataを再照合する。所有記録と本体が一致し、Metadataがない条件でだけ本体を取り除く。削除できない場合は `DELETE_FAILED` に記録して既存の復旧処理へ引き継ぐ。[元の実行記録](./20261203T144005Z-coordinator-rust-artifact-compensation.md)

## 変更Path

- `crates/awop-control-plane/src/runner_artifact_ingress.rs` と `crates/awop-control-plane/src/artifact_recovery.rs`。

## 検証

- Control Plane `3dc0c73` を基点とする作業ツリーで、対象単体試験1件と隔離PostgreSQL試験1件が成功。Migration 80件を適用・照合した。対象ファイルのRust整形と `git diff --check` は成功。

## Findings

- DB試験で、rollback後の本体除去、コミット済みMetadataがあれば本体を保持すること、本体が一致しない場合の保持と失敗監査を確認した。

## Follow-up

- 公開HTTPで登録が失敗した場合と、commit応答の喪失後に再送した場合の動作を確認する。配布版は未検証。
