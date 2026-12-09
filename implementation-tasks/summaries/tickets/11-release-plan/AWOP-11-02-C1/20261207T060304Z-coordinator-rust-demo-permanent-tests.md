# AWOP-11-02-C1 実行Summary

- Task: AWOP-11-02-C1
- Worker: coordinator
- Attempt: 固定Demo受入と合成Git回帰の恒久Rustテスト
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-07T06:03:04Z

## 実行結果

[初回の固定Demo実DB試験](./20261207T054854Z-coordinator-rust-fixed-demo-analysis.md)を、Control PlaneとRunner双方の恒久テストへ移した。Control Planeの `fixed_demo` は固定Demo Commitを使い、`synthetic_demo` は旧回帰試験と同じ合成ソースをローカルで生成してCommitが一致することを確認する。どちらも認証付きの初期解析開始、Runnerによる受領、実Gitと既存配布物の解析器によるDraft作成、認証付きの結果受信、Draft提出・確定を通る。対象Mapは0→1、同じCLIで別に作成したDEMO ProjectのMapは0のままで、解析Binding・Draft・Taskは残らなかった。

固定Demoで18件、合成ソースで19件のDraft候補を確認した。両方の許可されたパス、モード、Git object ID、種別が固定Git treeと一致した。固定Demoの `.env` はDraftと公開Mapから除外した。

## 変更Path

- control-plane `crates/awop-control-plane/tests/initial_analysis_demo_http.rs`、`docs/dev/demo-project-creation.md`
- runner `crates/awop-runner/src/runtime/initial_analysis.rs`、`crates/awop-runner/src/runtime/initial_analysis_demo_test.rs`、`crates/awop-runner/Cargo.toml`、`Cargo.lock`

## 検証

- Runnerの `cargo test --locked --offline -p awop-runner --lib --no-run` が成功。Control Planeの `cargo test --locked --offline -p awop-control-plane --test initial_analysis_demo_http <case> -- --exact --ignored --nocapture --test-threads=1` で、`fixed_demo` と `synthetic_demo` が各1件、各ケース内のRunner試験も1件ずつ非skipで成功した。
- 同じローカルPostgreSQLで80件のMigrationを適用した空DBから各ケースの専用DBを作り、検証後に削除した。
- 同じRunnerビルドでFinalizerの復旧通信と結果不明の再照合を検証し、2件成功した。実行した差分と登録作業ツリーの対象ファイルが一致することを確認した。

## Findings

- RunnerのWorker初回コンパイルでは、固定先 `37b6880` に既存Finalizer復旧処理が参照する関数3件がなかった。Control Planeと署名済みRunnerの配布版が参照する `c0fc610` にCargoの依存固定をそろえた結果、同じRunnerソースの対象ビルドと通信試験が成功した。
- Workerの初回報告は実DB未実行だった。Coordinatorが合成Gitと解析器の入力を区別し、合成リポジトリのローカルBindingと、公開Mapの基準Commitの照合を補って再検証した。外部のTLS・稼働中Runner・Stagingを使う受入は今回の対象外。

## Follow-up

- Rustの固定Demo受入・合成回帰の恒久テストは局所実行済み。既存のGitHub Actionsへの接続と実行結果、旧TypeScript回帰の撤去は残る。
