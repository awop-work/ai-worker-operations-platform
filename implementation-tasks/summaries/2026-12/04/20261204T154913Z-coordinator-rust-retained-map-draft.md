# 旧Supervisor情報付きMap草案の増分適用

- Worker `coordinator`
- Attempt 手動実行
- Outcome `completed`
- Execution Repository `control-plane`
- Updated At 2026-12-04T15:49:13Z

## 実行結果

旧版が Map 草案を保存するときに付けた `supervisorImpact` があっても、Rust の増分適用は草案本体の検証を通せる。付加情報は読取時のコピーから外し、保存値には残す。現行 MapVersion、草案本体、承認、対象範囲、統合証拠の検査は維持した。

## 変更Path

- `crates/awop-control-plane/src/map_incremental_application_proof.rs`
- `crates/awop-control-plane/src/map_incremental_application.rs`

## 検証

- 既存ローカルPostgreSQLの隔離DBで `awop-db apply-local` と `awop-db check-local` を実行し、80件のMigrationを適用・照合した。試験後に隔離DBを削除した。
- `cargo test --locked --offline -p awop-control-plane --lib map_incremental_application::tests::publish_rolls_back_the_map_on_task_rejection_and_completes_the_review_atomically -- --ignored --exact --test-threads=1` は1件成功。旧追加項目付き草案の適用、Version不一致、未定義の追加項目と不正な草案本体の拒否、必要Artifactがない場合のロールバックを確認した。前提がそろうとMap更新とTask完了が同じトランザクションで成立した。
- `git diff --check` は成功した。

## Findings

- `control-plane@26d9455` の `src/control-server/analysis/change-set-draft-ingress.ts` は通常草案に `supervisorImpact` を付加し、`src/control-server/persistence/map-change-set-impact-scope.ts` は適用時に草案本体を取り出す。`protocol@eaacd14:schemas/runner/map-change-set-draft.schema.json` は本体の未知項目を拒否する。Rustの適用時に旧付加情報を切り離す必要があった。[調査記録](./20261204T154110Z-review-retained-map-draft-slot-1-attempt-01.md)
- Workerの実行はDB認証設定がないため部分完了だった。Coordinatorが隔離DBで対象試験を実行して確認した。[実装記録](./20261204T154703Z-rust-cp-retained-map-draft-slot-1-attempt-01.md)

## Follow-up

- 配布版とStagingでの確認が残る。別経路の `VERIFIED_IMPACT` 専用草案は今回の増分適用の対象外。
