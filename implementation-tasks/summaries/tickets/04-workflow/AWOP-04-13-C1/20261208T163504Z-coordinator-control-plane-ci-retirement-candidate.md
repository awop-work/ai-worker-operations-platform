# AWOP-04-13-C1 Control Planeの重複DB CIの撤去候補

- Task: AWOP-04-13-C1
- Worker: Coordinator
- Attempt: `f9c1ecf` を基準にしたG2統合・撤去候補の照合
- Outcome: partial
- Execution Repository: control-plane、spec
- Updated At: 2026-12-08T16:35:04Z

## 実行結果

Control PlaneのG2統合候補35ファイルを、ローカルに記録された `origin/develop` の `f9c1ecf` に適用できることを一時Gitインデックスで確認した。統合候補のtreeは `83dc2087424ed8baa1535ca4ae5beda8dda09d70`。確認済みの旧21ファイルと、別枠のWorkflow結果継続11ケースおよびHuman Gateを対象に、重複CIを一度に外す候補を作った。

## 変更Path

- control-planeのローカル撤去候補は `.github/workflows/ci.yml`、`.github/workflows/task-workflow-continuity.yml`、`.github/CI.md`。
- specの `docs/migrations/rust/compatibility-matrix.md` に受入状況を追記。

## 検証

- 統合候補は `cargo fmt --all -- --check` と差分検査に成功。既存のRust実DBジョブは対象3試験用のDBを準備し、ビルド済みバイナリから同じ名前の試験を選択する。試験が実行されたことを成功行で確認する。
- 旧Workflow結果継続11ケースは、既存の実DB記録と候補のCI設定を再照合した。新たな同条件のDB実行は省いた。[旧11ケースの照合](../../../2026-12/08/20261208T163240Z-review-g2-workflow-continuation-gate-retirement-slot-2-attempt-01.md)
- 撤去候補を一時Gitインデックスへ適用し、差分とYAMLを確認した。必須Rustジョブと手動実DBジョブの定義は一致した。候補treeは `3bee232f2feabe217a2c54e5c25f87c8507b167d`。撤去差分のSHA-256は `b51d6bda699d1b06e3317a7a5d32dd4fca542e34c1e6338d56e9796fdcf85c8d`。

## Findings

- 公称の必須チェック `check` はRustジョブの成功を要求する。GitHubのブランチ保護に旧ジョブ名が登録されているかは未確認。
- G1の切替時の非空待機項目の照合が残る。統合・撤去候補はGitHub Actions未実行。

## Follow-up

- G1を受け入れた後は、統合と撤去を同じPRに含め、同じ候補で必須Rust DB CIを確認できる。取り込み前に旧ジョブ名の必須設定への影響を確認する。
