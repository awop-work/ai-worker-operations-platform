# port-census-native-runner-tests 実行Summary

- Task: port-census-native-runner-tests
- Worker: slot-1
- Attempt: fa4816d5-7d5c-416c-8ba6-739ba20a5798
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T13:34:09.853Z

## 実行結果

固定版の CI、旧テスト、Rust のバイナリ入口と一部の fixture を照合した。旧テストを Rust の CI ジョブで実行することと、Rust 製品に同じケースを実行することは区別できたが、旧ケース全件と Rust 側の期待値の対応付けは完了していない。したがって未移植ケースの網羅的な一覧や、以下の事例が Rust の他の経路で一切テストされていないという結論は出せない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 84ab9b8^{commit}; git rev-parse --verify f25d5bc^{commit}: 両固定 commit がローカルに存在することを確認した。テスト実行は行っていない。
- git diff --stat 84ab9b8 f25d5bc -- tests src distribution packaging: 指定範囲では tests 配下の 5 ファイルのみ差分があり、旧 TypeScript テストと実装が移植先にも大半残っている。
- git show / git grep / git ls-tree on the specified commits and read scope: CI、テスト入口、Rust 実行入口、選択したシナリオと fixture を静的に確認した。全ケースの対応照合は未完了。

## Findings

- 報告（未検証）: 観測: f25d5bc の .github/workflows/ci.yml:96 は cargo test --locked --workspace を実行し、同じジョブの 105–134 行は TypeScript の unit・integration テストを別途実行する。後者の実行自体は旧テストが Rust を対象にする証拠にはならない。
- 報告（未検証）: 観測: .github/workflows/ci.yml:163–201 は Rust 配布物を組み立て、実際の配布 CLI に status --fixture-invalid を渡し、終了コード 2、空の標準出力、固定エラーを検証する。同じ箇所の code graph 検査は同梱 Node と TypeScript analyzer を直接実行するもので、Runner の旧ケースを Rust で再実行する経路ではない。
- 報告（未検証）: 観測: .github/workflows/runner-release.yml:153–193 は Rust 配布物の組立・検証・署名・DMG 検証を行うが、旧テストの期待値を Rust Runner に適用するテスト入口はその手順に示されていない。
- 報告（未検証）: 観測: tests/integration/runner-native-cli-path.test.ts:7–51 は Node と Rust 向けに Swift host をビルドし、シンボリックリンクを通した引数転送および Rust runtime 欠落時の終了コードを確認する。Rust 側の runtime は /bin/echo へのリンクなので Rust Runner の動作検証ではない。これは host の Rust 配布構成に対する検証である。
- 報告（未検証）: 観測: tests/integration/awop-05-11-c6-r10-vm-task-boundary.test.ts:21–45, 369–714 は旧 TypeScript の ingress、journal、VM 境界を使い、正常終了、timeout、cancel、偽造結果、release blocker などを検証する。crates/awop-runner/src/main.rs:606–623 と execution/vm_fixture.rs には Rust の明示的な test-only VM 入口が存在するが、当該旧テストがそのバイナリを呼び出す証拠は確認できなかった。入口の存在だけでは旧シナリオの Rust 検証は成立しない。
- 報告（未検証）: 観測: tests/integration/awop-12-05-runner-faults.test.ts:18–59 は TypeScript transport、journal、ingress、recovery および 12-02 / 12-05 fixture・scenario を読み込む。この入口で Rust 製品を呼び出す根拠は確認できていない。
- 報告（未検証）: 観測: crates/awop-runner/src/cli_adapters/mod.rs:884–960 は旧 tests/unit/request-impact-analysis.test.ts と request-intake-conversation.test.ts を counterpart と明記し、Rust の structured intake の identity と impact の map reference を検査する。これは関連する期待値の Rust 検証の根拠だが、旧ファイル全ケースとの一対一の同値性を示すものではない。
- 報告（未検証）: 観測: xtask/src/package.rs:58–74 の組立済み unsigned fixture テストは #[ignore] であり、CI の通常の cargo test コマンドに --ignored はない。一方 CI は別途 assemble-unsigned と verify-unsigned を実行するため、配布検証全体が未実行という意味ではない。
- 報告（未検証）: 観測: 作業ツリーには既存の変更と未追跡ファイルがある。上記の根拠は作業ツリーではなく指定された固定 commit の内容に基づく。

## Follow-up

- 84ab9b8 の全テスト名・入力・assertion を抽出し、f25d5bc の Rust unit、実行バイナリ、シナリオ、同梱 fixture、CI の各入口とケース単位で照合する。特に各 TypeScript fixture が起動するプロセスと、それを Rust に差し替える入口の有無を確認する。
- 固定 commit の各 Rust テストと CI シナリオを旧期待値に逆引きし、同じ期待値を検証する根拠、旧実装のみを対象とする根拠、未判定をファイル・ケース別に記録する。
