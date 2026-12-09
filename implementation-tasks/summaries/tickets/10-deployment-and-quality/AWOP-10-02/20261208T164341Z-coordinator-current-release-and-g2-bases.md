# AWOP-10-02 配布元の差分とG2撤去候補の照合

- Task: AWOP-10-02
- Worker: Coordinator
- Attempt: 固定された配布元と撤去差分のGit照合
- Outcome: completed
- Execution Repository: spec、control-plane、runner、protocol、web
- Updated At: 2026-12-08T16:43:41Z

## 実行結果

M0後の配布元の追跡を、Control Plane `f9c1ecf` まで更新した。既に照合済みの34コミットに、復元拒否の実DB試験、Scope承認と結果継続、Explore受理の3件を加えた。対象5リポジトリの37コミットはすべて変更台帳に対応する。

| リポジトリ | 配布元 | M0以後の第一親 |
| --- | --- | ---: |
| Control Plane | `f9c1ecf` | 12 |
| Runner | `5375901` | 7 |
| Protocol | `c0fc610` | 3 |
| Web | `68adf446` | 3 |
| spec | `68291e3` | 12 |

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`

## 検証

- 各固定コミットの第一親の件数とGit treeを読み直した。追加3件は復元拒否試験の取り込み、Scope承認の配布、Exploreの受理修正の記録と一致する。[先行34件](../../../2026-12/08/20261208T035819Z-coordinator-g1-deployed-change-ledger.md) · [PR #181](../AWOP-10-03-R2/20261208T002003Z-coordinator-restore-rejection-merge-notification.md) · [PR #182](../../04-workflow/AWOP-04-13-C1/20261208T074950Z-coordinator-staging-workflow-scope-cutover.md) · [PR #183](../../04-workflow/AWOP-04-04-D1/20261208T084840Z-coordinator-explore-parity-merge.md)
- Runnerの旧Node起動12パス、Protocolの旧比較器、中央の旧プローブ2本の撤去差分を、各配布元と同じローカル `origin/main` の一時Gitインデックスへ適用できた。差分検査は成功。個別試験は既存の結果を参照した。[Runner](../../05-local-runner/AWOP-05-10-C0/20261208T115955Z-coordinator-swift-rust-launcher.md) · [Protocol](../../../2026-12/08/20261208T035049Z-coordinator-g2-protocol-comparator-candidate.md) · [中央](../AWOP-10-02-C1/20261208T033257Z-coordinator-legacy-probe-retirement-candidate.md)

## Findings

- 上記の台帳と候補を照合した範囲では、配布元との未管理差分は0件。コミットに対応する記録の確認と、G2の最終CIは別の検証として扱う。

## Follow-up

- G2の各候補を取り込む際に、対象版で既存の必須CIを確認する。
