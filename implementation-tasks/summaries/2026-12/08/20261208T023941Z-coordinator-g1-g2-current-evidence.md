# G1・G2の現行版と既存試験の照合

- Worker: `coordinator`
- Attempt: 現行配布ソースと既存の回帰記録の照合
- Outcome: `partial`
- Execution Repository: `spec`、`runner`、`control-plane`
- Updated At: 2026-12-08T02:39:41Z

## 実行結果

条件付き互換性差として残っていたR1は、完了済み操作を繰り返さない復旧経路が配布元にあり、局所HTTPSと隔離実DBで必要な挙動を確認済み。R7は旧版の90秒タイムアウトがRust版にもあり、保存済み結果の再送は取り込み後のCIで確認済み。両項目の今回の移植範囲について、新たな製品コードの修正対象は確認されなかった。Stagingで実Taskから作った復旧対象を使うR1の通し試験と、切断で実行中のCodexを停止するR7の通し試験は第2フェーズで扱う。

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`
- `docs/migrations/rust/feature-inventory.md`

## 検証

- Runner 0.2.7の配布元 `5375901` はPR #75の検証済み入力と同じtree。ローカルの入力 `c2bf309` のtree `0b07d9d` を0.2.6 `70cb1fa` と比較した。変更6ファイルは初期解析2ファイルと版情報4ファイル。 `runtime.rs`、`runtime/recovery_session.rs`、`finalizer.rs`、`runtime/lease_checkpoint.rs` は同一だった。旧TSの `src/` は基準版 `84ab9b8` と同一。RustのProtocol固定先も `c0fc610` を維持した。[0.2.7の配布記録](../../tickets/09-interface-and-artifacts/AWOP-09-19-C26/20261208T021952Z-coordinator-staging-project-analysis-retry.md)
- Control Plane `ecd2b5c7` の `runner_finalizer_queue.rs` とCLIの排出判定を読み、合成Gitと隔離実DBの成功記録を照合した。完了済みPushの観測と同一証拠の再送、旧CommitとPushを飛ばしてDraft PRの命令1件を返す公開API、証拠がない場合の再開と排出の拒否を確認した。レビュー報告は0.2.7のGit objectを直接参照できなかったため `changes_requested` とし、Coordinatorが同一treeの既存候補から補った。[Runnerと実DB](../../tickets/09-interface-and-artifacts/AWOP-09-19-C11-D1-R1/20261207T064444Z-coordinator-runner-finalizer-db-reconciliation.md) · [公開APIとDB](../../tickets/09-interface-and-artifacts/AWOP-09-19-C11-D2/20261206T181836Z-coordinator-finalizer-resume-http.md) · [R1レビュー](./20261208T023719Z-review-g1-finalizer-current-acceptance-slot-1-attempt-01.md)
- Rustの `analysis/initial_impact.rs:199` が呼ぶ `cli_adapters/process_io.rs:224–241` で、旧TSの `semantic-supervisor.ts:23–31` と同じ90秒の上限を確認した。停止を確定できない場合に保留する挙動と、確定済み結果の再送は既存CIの合格記録を使用した。[旧TSの照合](../../tickets/09-interface-and-artifacts/AWOP-09-19-C26/20261208T023016Z-coordinator-ts-analysis-stop-scope.md) · [0.2.7のCI](https://github.com/awop-work/awop-runner/actions/runs/47966001739)
- G2では現行作業ツリーの `Makefile`、`package.json`、配布スクリプト、CIの呼び出し元を確認し、中央の移行・互換検証の運用入口はRustで動くことを確認した。旧TSの移行・互換プローブ2ファイルを参照する配布試験は残る。RustテストのCLI拒否4件と実DBでの正常経路は既に記録がある。旧試験は移行中の失敗で後続を止め、合意したテストスキーマを片付ける場合も確認する。Rust側の製品コードに対応処理はあるが、対応する失敗ケースをRustで実行した記録は確認できない。[中央の入口のレビュー](./20261208T023705Z-review-g2-central-rust-entrypoints-slot-2-attempt-01.md) · [正常系の移行試験](../../tickets/10-deployment-and-quality/AWOP-10-02-C0/20261207T102003Z-coordinator-rust-local-migration-probe.md)
- 今回は固定ソースと成功済み試験を照合した。試験の再実行や共有環境の変更は実施していない。

## Findings

- M0の `baseline.json` は、運用担当の確認に基づき、別の本番稼働先がなくStagingと署名済みRunnerの導入を受入対象に記録している。
- 配布試験が参照する旧TSプローブ、Web向けNode、既存の旧版復旧用入口は用途が異なる。中央の旧TSファイル2件は試験の対応を移してから撤去する。

## Follow-up

- G1はAWOP-05-11の試験専用Transportの証拠、同じ条件に揃えたQueue・CI時間を引き続き照合する。
- G2は中央の移行失敗時の回帰試験と、ローカルで通ったControl PlaneのBrowser実DB試験を必須CIへつなぐ。旧実装と旧比較器の撤去はG1受入後に行う。
