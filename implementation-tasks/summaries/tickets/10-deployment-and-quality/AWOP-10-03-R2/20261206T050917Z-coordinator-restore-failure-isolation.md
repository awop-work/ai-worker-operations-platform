# AWOP-10-03-R2 実行Summary

- Worker: `coordinator`
- Attempt: 手動追加検証
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-12-06T05:09:17Z

## 実行結果

旧版の復元試験で未照合だった3条件を、Rust Control Planeの既存PostgreSQL復元試験に追加して確認した。

## 変更Path

- `crates/awop-control-plane/src/backup_local_test.rs`。Staging配布元 `7712161` の検証用チェックアウト内の試験差分。検証したファイルのGit blobは `e001797fea37dd4a4b768a1f6e650ab54942e687`。
- `.github/workflows/ci.yml`。既存のRust DBジョブで復元の正常系を実行したあと、専用DBを初期化し、同じPostgreSQLで拒否ケースを実行する。

## 検証

- 既存PostgreSQL上の専用DBに80件のMigrationを適用し、`cargo test -p awop-control-plane --lib --locked --offline -- --ignored --test-threads=1 postgres_restore_stops_on_archive_or_project_deletion_failure` が1件成功。対象DBとテスト用ロールは検証後に削除した。
- 別Projectからのバックアップ指定はアーカイブ適用前に拒否された。アーカイブ適用に失敗するとArtifact本文と復元世代テーブルが作られなかった。削除記録の再適用が失敗するとArtifact本文が存在せず、元の復元世代が保たれた。
- `cargo fmt --all -- --check`、`git diff --check`、変更したCIステップのBash構文検査が成功。暗号化バックアップの別Project・改ざんを拒否する既存単体試験も成功した。暗号化ファイルからの復元成功と復元前のセッション失効はControl Plane CI `47595824693` の第2試行で確認済み。

## Findings

- 別Projectの指定と2種類の失敗時に、復元途中のArtifact本文が提供されない。暗号化ファイルとカタログの両入口は、検証した候補を同じ `restore_candidate` に渡す。対象の本体コードの修正は不要と判断した。
- 今回加えた試験はローカルで実行済み。失敗条件を暗号化ファイルのインポート経路で通す検証と、追加分のCI実行は未確認。

## Follow-up

- G2で旧比較試験を撤去する前に、変更をRust側のCIに取り込み、ジョブの成功を確認する。
