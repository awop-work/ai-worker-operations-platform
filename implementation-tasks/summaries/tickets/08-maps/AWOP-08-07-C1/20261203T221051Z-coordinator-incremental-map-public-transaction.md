# AWOP-08-07-C1 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／公開適用のトランザクション検証
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T22:10:51Z

## 実行結果

[前回の書込処理の検証](./20261203T165014Z-coordinator-rust-map-completion.md)に続き、Rustの公開適用関数を実際に呼んだ。必須Artifact不足でMapとTaskの書込みが巻き戻る。条件がそろうと、従来のMap更新と証跡の複製、TaskのDONEと状態履歴を同一トランザクションで保存する。適用済みの変更を再送すると版競合を返す。

## 変更Path

- `crates/awop-control-plane/src/map_incremental_application.rs`
- `crates/awop-control-plane/src/map_incremental_consistency.rs`

## 検証

- `cargo test --locked --offline -j 2 -p awop-control-plane --lib map_incremental -- --include-ignored --test-threads=1` は9件成功、失敗0件。1件の公開適用試験で、変更セット、Map版、リポジトリの基準コミット、Impact、統合証跡、Task版・状態・履歴、Map監査を適用前後と再送後で照合した。
- 初回の試験データは、変更案の状態と親ディレクトリが既存契約を満たしていなかった。変更案を `PROPOSED` とし、基準グラフに親ディレクトリを保存して再実行した。
- `awop-db apply-local prisma/migrations` と `awop-db check-local prisma/migrations` は80件すべて成功。検証専用に作成したDBを削除した。
- 対象Mapファイルの `rustfmt --check` とControl Planeの `git diff --check` は成功。

## Findings

- `crates/awop-control-plane/src/map_incremental_application.rs` の公開関数を通したため、書込ヘルパー単体の確認で残っていたトランザクションの結合を検証できた。
- 旧Control Plane `26d9455` と現行Rustの通常HTTPから増分適用を呼ぶ経路は確認できていない。検証したのは公開ライブラリ関数と永続状態。

## Follow-up

- G1・G2の配布版と実環境の検証を継続する。
