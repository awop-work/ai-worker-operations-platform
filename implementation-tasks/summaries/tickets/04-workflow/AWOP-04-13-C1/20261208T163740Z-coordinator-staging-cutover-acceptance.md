# AWOP-04-13-C1 G1の通常Staging切替の受入

- Task: AWOP-04-13-C1
- Worker: Coordinator
- Attempt: PR #183配布記録の要件との照合
- Outcome: completed
- Execution Repository: spec、control-plane
- Updated At: 2026-12-08T16:37:40Z

## 実行結果

G1の通常Staging切替を、既に完了したPR #183のRust版配布で受け入れた。新規受付停止、旧Controllerの処理排出、同一DBの引き継ぎ、新Controllerのreadiness、受付再開の記録がそろっている。待機項目の有無は、配布時の観測値として扱う。

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`

## 検証

- Staging配布手順と移行計画G1の排出条件を読み、既存の配布記録と照合した。Stagingの `f9c1ecf` は必須CI通過時と同じGit treeで、DBの復元世代と配布ダイジェストが一致した。[Staging配布](20261208T123002Z-coordinator-staging-explore-rejection-cutover.md)
- 保留中OAuth処理のID保持は、同じVPSの隔離DBで旧新Controllerを切り替えた既存試験で確認した。[隔離DBの切替](../../../2026-11/29/20261129T175545Z-vps-g1-g2-rehearsal.md)

## Findings

- 通常配布の前提は新規受付の停止と、終了していない実行・外部操作の排出。切替時に既に永続化された待機項目があれば、同じDBで引き継ぐ。
- 承認・実行待ちの項目を含む実Staging切替の実績は今回得られていない。前の報告でこの追加確認を通常切替の受入条件にした判断を訂正した。

## Follow-up

- G1全体の受入は残る計測・配布元の照合まで確認する。G2の統合候補は既存の必須CIで確認する。
