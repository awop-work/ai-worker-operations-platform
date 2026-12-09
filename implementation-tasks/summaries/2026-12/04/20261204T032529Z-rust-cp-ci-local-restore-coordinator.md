# ローカルバックアップ復元のCI試験 実行Summary

- Task: rust-cp-ci-local-restore
- Worker: Coordinator
- Attempt: 手動実装・検証
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-04T03:25:29Z

## 実行結果

既存のRust PostgreSQL CIに、ローカルバックアップの作成と復元の試験を追加した。既存のPostgreSQLサーバーとアーカイブコマンドを使い、移行済みの合成Projectを専用の空DBに復元する。Control Planeの現行Rustライブラリで選択実行が必要なDB試験は、全26件がCIの対象になった。

## 変更Path

- `.github/workflows/ci.yml`
- `crates/awop-control-plane/src/backup_local_test.rs`

## 検証

- ローカルPostgreSQLで80件のMigrationを適用・照合し、CIから抽出したアーカイブ処理とCargoコマンドを実行した。対象1件が成功し、失敗・ignoreは0件だった。
- 復元したArtifact本文を照合し、削除済みの本文が復元されないことと、改変アーカイブ・版不一致の拒否を確認した。復元先のブラウザーセッションは失効し、元DBのセッションは有効のままだった。
- `bash -n` と `git diff --check` は成功。この実行で作成したDB2件を削除した。

## Findings

- GitHub Actionsでの実行は未確認。

## Follow-up

- 旧Map表示は次の互換性差として追跡する。[読取りレビュー](./20261204T032309Z-review-baseline-map-root-compatibility-slot-1-attempt-01.md)を補い、旧 `26d9455` の `baseline-analysis/setup-read.ts` が、現在のMapRootを欠く保存状態でもProject Adminに `initialAnalysis: null` を200で返すことを原典で確認した。Rustの読取りと登録は同じ `setup` を使うため、変更時はGETの表示とPOSTの受付判定を別々に検証する。
