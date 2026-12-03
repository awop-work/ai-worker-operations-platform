# AWOP-09-08-R5 添付削除後の状態と監査を復旧

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T05:20:38Z

## 実行結果

保持期限後の削除試行が記録され、添付本体が既に存在しない場合、定期処理が削除済み Metadata と成功監査を同じトランザクションで確定する。保存ディレクトリが利用できることを確かめ、削除失敗後の再試行時刻を守る。確認できる有効参照が戻った添付は既存の参照復旧を優先する。[受入条件](../../../../09-interface-and-artifacts/tickets/AWOP-09-08-R5-pr89-rollback-compensation-lifecycle-retry.md)

削除を実行する経路も、保存先にアクセスできることと本体の不在を確認してから成功を記録する。保存先にアクセスできない場合は `DELETE_FAILED` と翌日の再試行時刻を記録する。

## 変更Path

- `crates/awop-control-plane/src/artifact_recovery.rs`
- `crates/awop-control-plane/src/artifact_retention.rs`
- `crates/awop-control-plane/src/artifact_volume.rs`
- `crates/awop-control-plane/src/artifacts.rs`
- `.github/workflows/ci.yml` の Rust PostgreSQL 試験対象

## 検証

- 隔離 PostgreSQL 17件が通過。中断後の削除確定、再試行時刻の前後、直接の削除と定期復旧における保存先の不達、本体の存続、試行履歴の有無、参照が戻った場合、成功監査が1件に収まることを確認した。
- キャッシュ済み依存で Rust 単体試験139件、ライブラリ Clippy、整形、`git diff --check` が通過した。

## Follow-up

通常の添付を新規の自動削除へ進めるには、既存の Task、Human Gate、Decision、Release Evidence の有効参照と最後の解除時刻を確定できる必要がある。この変更は既に削除試行を記録済みで本体が消失した添付の復旧を扱う。[保持要件](../../../../../requirements/09-interface-and-artifacts.md#163-artifactの内容)
