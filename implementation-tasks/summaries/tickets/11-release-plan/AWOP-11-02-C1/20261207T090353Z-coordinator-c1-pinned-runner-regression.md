# AWOP-11-02-C1 実行Summary

- Worker: Coordinator
- Attempt: 配布候補と一致するAnalyzerを使った固定・合成Source回帰
- Outcome: partial
- Execution Repository: control-plane、runner、spec
- Updated At: 2026-12-07T09:03:53Z

## 実行結果

Mac向け仮 `0.2.5` の未署名パッケージに含まれる公式Node原本とAnalyzerを使い、固定Demoおよび合成GitのRust回帰を実行した。どちらもRunnerから草案を提出・確定でき、対象ProjectのMapは版0から1、独立Projectは版0のままだった。

## 変更Path

- spec `docs/migrations/rust/compatibility-matrix.md`。

## 検証

- `cargo test -p awop-control-plane --locked --offline --test initial_analysis_demo_http` の `fixed_demo` と `synthetic_demo` をそれぞれ非Skipで実行。現行候補でコンパイルしたRunner子テストを使用した。隔離PostgreSQLに移行SQL 81件を適用し、ケースごとに別の新規DBを使用した。
- 固定Demo `504a6944aec65b5cf4e03c5cf47ed052c132bc58` で草案ノード18件、合成Gitで19件。固定DemoのGit状態は試験前後ともクリーン。試験用コンテナは片付けた。
- 未署名候補を既存の `awop-runner-xtask stage-unsigned` で署名用の隔離領域へ複製した。`verify-unsigned` を実行し、通常ファイル18件のSHA-256とCLIシンボリックリンクの一致を確認した。

## Findings

正式C1が要求する固定Demoの実Git解析はローカル受入。現在の必須CIの旧回帰は合成Sourceだけを実行する。置換するRust CIに非公開Demo checkoutを追加する必要はない。

現行RunnerのGit読取経路はmacOSのプロセスグループ観測を使うため、既存合成回帰の代替は非rootのApple Silicon Macで行う。Analyzerの実行に必要なものはNode、`bridge.js`、そのimport先の `static-code-graph.js`、TypeScript。仮 `0.2.5` の検証済みパッケージにすべて含まれる。Runner子テストは現行作業ツリーにあり、登録HEAD `1699715` のGit treeには含まれていない。

## Follow-up

Runnerの子テストを含む完全なCommitを確定し、利用を承認されたmacOS CIで合成SourceだけのRust回帰を接続する。旧回帰の撤去は新CIの非Skip成功を確認した後に行う。署名と公証は別途実施する。
