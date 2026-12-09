# AWOP-11-02-C1 実行Summary

- Worker: `coordinator`
- Attempt: 固定Demo・合成初期解析のDEMO設定とRunner出力の受入
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-07T12:32:04Z

## 実行結果

Workerの現行attemptを受け入れた。旧C1の検証に対応する、DEMO作成時の設定3件ON、有効な管理者所属、Map版0と、Runner解析結果の対象Commit・未対応形式0件・未確定項目0件を、既存の固定・合成初期解析の両試験に追加した。

## 変更Path

- control-planeの `crates/awop-control-plane/tests/initial_analysis_demo_http.rs`。
- specの `docs/migrations/rust/compatibility-matrix.md`。

## 検証

- [Worker報告](./20261207T122853Z-slot-1-attempt-03.md)と実差分を照合した。検証ブランチ `52dbf82` のコピーに同じテストファイルを適用し、整形、対象コンパイル、`git diff --check` を確認した。
- 既存PostgreSQLで81件のマイグレーションを適用した一つのテンプレートから、各試験の専用DBを作成した。固定Demoは18ノード、合成Gitは19ノードとなり、それぞれ親・子テストが1件成功した。失敗・スキップは0件。専用DB・ロールを削除し、固定Demoチェックアウトに差分がないことを確認した。
- 通常のBrowser ProjectのSTANDARDと設定3件OFF、有効な管理者所属は、同じControl Planeの必須Rust HTTP試験が確認している。対象の旧ケースを重複させず、別試験の成功を[GitHub Actions](https://github.com/awop-work/awop-control-plane/actions/runs/47814544822)で確認した。

## Follow-up

- 追加条件を含む候補のGitHub反映と、通常PRで合成回帰を必須実行する経路の確認が残る。旧DEMOのRunner受領準備の差はAWOP-05-10-R54で扱う。
