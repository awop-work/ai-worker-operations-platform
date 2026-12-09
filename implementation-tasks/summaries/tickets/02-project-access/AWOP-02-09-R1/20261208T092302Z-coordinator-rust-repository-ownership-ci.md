# AWOP-02-09-R1 Repository所有権と旧Identityの回帰試験

- Task: AWOP-02-09-R1
- Worker: Coordinator
- Attempt: G2の旧Critical DBゲートとの照合
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T09:23:02Z

## 実行結果

`f9c1ecf` を基準に、別Projectから同じCanonical Identityを並行登録すると成功1件・競合拒否1件になり、拒否応答とAuditに競合先の情報が含まれないことを確認した。Runner連携が残る間は解除を拒否し、解除してから別Projectへ登録すると旧DISABLED行と新ACTIVE行が残った。GitHubの確認結果だけをRustの試験時に差し替え、認証、DB、競合判定、監査は公開HTTPの処理を通した。基準Branchの確認失敗と監査書き込みの失敗ではRepositoryが増えなかった。

RustのMigration実行で旧Identity表記9種を現在のCanonical Identityへ変換した。衝突する旧行では更新を拒否し、元の行と一意インデックスが維持され、失敗を完了済みと記録しないことを確認した。

## 変更Path

- `crates/awop-control-plane/src/browser_repository_register.rs` と `src/github_repository_probe.rs` の試験の接続
- `crates/awop-control-plane/src/browser_repository_ownership_test.rs`
- `crates/awop-control-plane/tests/database_contract.rs`
- `.github/workflows/ci.yml`

## 検証

- 追加した所有権HTTP試験1件とMigration試験1件が、同じ一時PostgreSQL内の専用DBで成功。最初の試行では試験側の競合応答形式とMigration件数の前提を訂正し、この2件だけを再実行した。
- 統合候補の `cargo +stable fmt --all -- --check` と `cargo +stable clippy --locked --offline --lib --tests -- -D warnings`、CIのYAMLと `bash -n`、固定Git treeへの差分適用確認は成功。登録解除・コメントの追加試験を含む8ファイルの候補の差分SHA-256は `214654b1c25fbc2bc240d3b20aa5cc398ef4f13e9a93fd980f623ef0d0d0f06d`。

## Findings

- 2026-12-08のRepositoryレビューの `finding-6`（同時登録）はJevが `UNRESOLVED`。候補の実測で、旧 `repository-ownership.test.ts:792–907` に対応する勝者の件数と拒否時の非開示を確認した。
- `finding-7`（解除と移動）はJevが `NO_FIX`、要件確認の助言とともに閾値未満。現行要件02 §4.1とRustの実測から、解除前の安全条件と履歴付き移動を残すべきと判断した。
- `finding-9`（旧IdentityのMigration）はJevが `UNRESOLVED`。証拠の食い違いを確認するという助言も閾値未満。既存のMigration 37本を先に適用し、ID末尾33の実SQLをRust経由で適用する局所試験で、更新と衝突それぞれの保存状態を確認した。[対象レビュー](../../../2026-12/08/20261208T091010Z-review-g2-repository-ownership-test-input-f9c1ecf-slot-2-attempt-01.md)

## Follow-up

- 次は統合候補の必須CIを1回実行し、追加した検査の非skipを確認する。同じProjectで再登録した場合の監査種別や、失効した復元世代での更新拒否・監査は個別に照合する。旧ゲートは維持中。
