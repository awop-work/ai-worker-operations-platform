# AWOP-04-13-C1 Scope承認と結果継続のStaging反映

- Task: AWOP-04-13-C1
- Worker: Coordinator
- Attempt: PR #182のCIとStaging切替
- Outcome: completed
- Execution Repository: control-plane、spec
- Updated At: 2026-12-08T07:49:50Z

## 実行結果

Scope承認とWorkflow結果継続を修正したPR #182を、必須CI成功後に `develop` の `4bf524c` に取り込んだ。マージ後のGit treeはCIが検証した `772ee22` と一致した。中央の配布実行はランナー待ちだったため、今回の実行を取り消し、既存SSHでStagingに反映した。受付を一時停止して旧Controllerの排出を確認し、`ecd2b5c7` から `4bf524c` に切り替えた。新しいプロセスの正常応答を確認し、受付を再開した。[PR #182](https://github.com/awop-work/awop-control-plane/pull/182) · [必須CI](https://github.com/awop-work/awop-control-plane/actions/runs/48010082507)

初回と2回目のCIでは、Scope試験が書き込んだ待機情報または解放済みLeaseが、同じ試験DBを使うMap・復元試験に残った。Scope試験を既存のブラウザー試験DBの複製に移した。同じローカルPostgreSQLでブラウザー、Scope、Runner、Map、復元、CLI受領の対象11試験が成功し、GitHubのRust契約試験とCritical database gatesも成功した。

## 変更Path

- control-plane: `.github/workflows/ci.yml`、`crates/awop-control-plane/src/browser_gates.rs`、`crates/awop-control-plane/src/human_gate_write.rs`、`crates/awop-control-plane/src/runner_task_receipt.rs`、`crates/awop-control-plane/tests/browser_auth_http.rs`
- spec: `docs/migrations/rust/compatibility-matrix.md`

## 検証

- Scope承認の4分岐とCheckpoint後のLease解放、Map増分更新の原子性、復元の競合拒否と旧処理の無効化、CLI受領と結果の出所を専用PostgreSQLのCIで確認した。
- Stagingの `awop-demo` で受付停止後と新Controllerの受付再開前に待機状態を照合した。READY・WAITINGのTask、未決のHuman Gate、未受領の会話は前後とも各0件。待機状態の照合値とDBの復元世代は一致した。受付再開後も新しい配布版が正常に応答した。
- Runnerのレビューでは、Control Planeの合成CIが固定する旧版 `ac3e22e8` を導入済み版として指定したため、報告を `changes_requested` とした。実際の公証済み0.2.7では、通知を担う3ファイルが0.2.6の通知修正版と一致し、このMacの実行ファイルも検証済み配布物と一致した。Stagingの成功記録で現行セッションへの通知と初期解析結果の保存を確認済み。Jevの再評価は閾値未満の `NO_FIX` で、根拠の競合の照合を提案した。Coordinatorは旧CI固定版と実配布版を区別し、通知の追加修正は不要と判断した。[Runner初期解析の実機記録](../../09-interface-and-artifacts/AWOP-09-19-C26/20261208T021952Z-coordinator-staging-project-analysis-retry.md)

## Follow-up

- G1のStaging切替と受付再開は確認済み。今回は待機レコードがなかったため、既存の非空の待機状態を保持するStagingでの確認は残る。
- G2の旧ランタイム、比較器、重複CIの撤去はG1の受入後に行う。
