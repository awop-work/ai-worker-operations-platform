# review-g2-candidate-cross-repo-ci-20261209 実行Summary

- Task: review-g2-candidate-cross-repo-ci-20261209
- Worker: slot-1
- Attempt: 210b5eb7-6c34-4614-b90f-2893a70720fb
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-09T01:48:35.723Z

## 実行結果

中央候補では Rust 配布 workflow が存在しないローカル Action を参照している。CP の合成 Demo と Runner の Protocol 依存は固定コミットを使うため、候補間の統合確認にはならない。候補は Git 管理された checkout ではないため、欠落が実際の削除差分かは確定できない。

## 変更Path

- なし

## 検証

- 指定された候補の CI、配布スクリプト、固定参照を静的に確認: 読み取りのみ。外部接続、試験実行、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 【観測・高】中央候補の .github/workflows/deploy-staging.yml:206、:390 と .github/workflows/deploy-production.yml:203、:387 は ./.github/actions/build-rust-control-plane を呼ぶが、中央候補の .github/actions 自体がない。Staging の Rust CP と Production の CP は preflight の Action 解決で停止し、配布物を生成できない。通常の中央 repository には同 Action が存在する。ただし候補は Git checkout ではなく、候補作成時の省略か削除差分かは判定できない。
- 報告（未検証）: 【観測】CP 候補の .github/workflows/ci.yml:58-73、:116-143 は Runner ac3e22e8b25012547f91e5045f4f08b948560988 を checkout し、そのテストバイナリと配布物を作る。.github/actions/run-rust-synthetic-demo/action.yml:42 から crates/awop-control-plane/tests/initial_analysis_demo_http.rs:421-435 に達し、その固定 Runner のテストを実行する。これは旧固定コミットの実行であり、Runner 撤去候補の実行ではない。
- 報告（未検証）: 【観測】Runner 候補の .github/workflows/runner-release.yml:74-79、:144-156 は npm 依存を導入して配布物を作る。package.json:26 は Protocol 11c5bc6ea5aac5b6b335536417daa01259e966be に固定され、Cargo.lock:49 は Rust Protocol c0fc610e8af889464bf0ee57324ffeb65b0a00d8 に固定される。CP 候補の Cargo.lock:127 も後者を固定する。したがって現在の参照だけでは Protocol 候補の削除による故障とは判定できず、旧固定先を読み取っている。
- 報告（未検証）: 【観測】Runner 候補の scripts/runner-release.sh:67-81 は Rust バイナリと TypeScript analyzer、Node runtime を配布物へ渡し、scripts/build-runner.sh:17-23 は analyzer と native 部品を構築する。Node の存在だけでは削除対象の旧 Runner 実装が実行される証拠にはならない。許可された範囲では配布ツール内部の実装を追跡できず、旧実装への到達を断定できない。
- 報告（未検証）: 【観測】Protocol 候補の .github/workflows/ci.yml:50-60 は契約比較を実行する。conformance/v1/verify-common.mts:17-22 は旧 subpath の package export を読み込むが、そのファイルが CI から実際に呼ばれるか、また候補で削除された実装に到達するかは、許可された範囲だけでは確定できない。

## Follow-up

- 中央候補に build-rust-control-plane Action が欠落した理由を候補作成元の差分で確認し、実際に削除される場合は配布経路を復旧する。
- 候補コミット作成後、GitHub 上で CP の固定 Runner と CP／Runner の固定 Protocol を候補コミットに切り替えた統合 CI と、中央の Rust 配布 build が対象候補を取得することを確認する。既存の成功済み局所試験は繰り返さない。
- 旧実装への実到達を確定するには、Runner 配布 xtask と Protocol 契約比較の呼び出し元を読むための追加 read scope が必要。
