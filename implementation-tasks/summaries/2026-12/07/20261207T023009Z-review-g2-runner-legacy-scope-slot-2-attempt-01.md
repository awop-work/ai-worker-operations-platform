# review-g2-runner-legacy-scope 実行Summary

- Task: review-g2-runner-legacy-scope
- Worker: slot-2
- Attempt: e05d2ce4-a64f-457b-ac50-8942ace9d97b
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-07T02:30:09.226Z

## 実行結果

現行の作業ツリーでは、起動・配布の本体はRustで、旧TypeScriptから静的コードグラフ解析を呼び出している。旧実装の大部分は削除候補だが、CIと旧テストが依存しており、機能ごとのRust側の同等検証を確認するまでは一括削除できない。bridgeを明示的に許可した正式根拠は指定された要件文書から確認できなかった。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADは1699715a3367d5f2b5e7314d115b98911a1da718。多数の未コミット変更と未追跡ファイルがあり、以下はそれらを含む実際の作業ツリーを読んだ結果。db5df68との同一性は仮定していない。
- 指定範囲の静的読取と参照検索: 実装、テスト、サービス操作、外部接続は実行していない。テスト成功や配布物の実動作は未検証。

## Findings

- 報告（未検証）: 観察: package.jsonのstartはscripts/start-runner.shを経由して検証済み配布物のbin/awop-runnerを起動する。scripts/build-runner.shはRustバイナリ、Swift helper、解析bridgeをビルドする。README.mdとxtask/src/assemble.rsも旧Node Runner全体ではなくRust本体を配布する構成を示す。
- 報告（未検証）: 観察: analyzers/typescript/bridge.tsはsrc/initial-analysis/static-code-graph.tsを直接呼ぶ。処理は入力されたsourceと利用可能パスを受け取り、TypeScript構文解析、相対module解決、コードグラフのnode・edgeおよび未解決呼び出し数の生成に限られる。crates/awop-runner/src/runtime/initial_analysis.rsとanalysis/legacy_typescript.rsは同梱Nodeとbridgeを起動し、返却graphを検証する。xtask/src/assemble.rsとxtask/src/package.rsはbridge、static-code-graph、Node、TypeScriptを配布・検証対象としている。これらは現行経路で必要。
- 報告（未検証）: 未解決: requirements/10-deployment-and-quality.mdの17.2はLocal Runner本体のRust移植と公開API・永続形式の維持を定めるが、指定文書にはこのbridgeの明示的な許可やその範囲は見当たらない。上記は実装上確認できた処理範囲であり、正式な例外承認を証明するものではない。
- 報告（未検証）: 観察: native/runner-host.swiftには旧Node入口の条件分岐が残るが、scripts/build-runner.shはAWOP_RUST_RUNNER_BUNDLEを指定し、Rustのawop-runner-runtimeを選ぶ。一方、Swiftの旧分岐は旧fixture等が使う可能性があるため、単独で安全に撤去できるとは確定できない。
- 報告（未検証）: 提案: bridgeが直接必要とするstatic-code-graph.tsを除く旧srcのRunner本体、旧native/keychain-bridge.ts、旧packaging/release.tsとdistribution/*.tsは、現行配布入口からの撤去候補。旧src/runtime/main.ts、旧installationコード、旧テストはこれらに依存するため、参照の閉包と代替検証をファイル単位で確認してから削除する。Rust側に同名機能が存在するだけでは同等性の証明にならない。
- 報告（未検証）: 提案: .github/workflows/ci.ymlのRust workspaceテスト、未署名配布物の組立・検証・CLI確認・同梱bridge smoke testは維持する。現状CIは旧TS unitとintegrationも実行し、integrationはzero-skipでGit通知喪失後の照合テストの存在も確認する。Git二重実行防止、credential、session復旧、process cleanup、VM境界、配布署名・インストールに関する旧テストとfixtureは、Rustまたは実配布経路で同等の検証がCIで実行されることを確認するまで残す。
- 報告（未検証）: 観察: tests/unit/initial-analysis/static-code-graph.test.tsは現行bridgeが使う解析器を直接検証するため、他の旧Runnerテストと一括して削除しない。CIの同梱bridge smoke testは返却versionの確認であり、解析内容全体の同等検証を示さない。README.md記載のshared Control Plane acceptance testは通常のintegration収集対象外。
- 報告（未検証）: 観察: package.jsonのversionはscripts/runner-release.shおよび.github/workflows/runner-release.ymlでRust package versionとの照合に使われる。package.json自体やNode依存を旧Runnerの残骸として一括削除できない。

## Follow-up

- bridgeの正式な許可範囲を判定するには、対象のADR・Decisionまたは正式Ticketを提示するか、その読み取り範囲を指定してください。
- 削除対象を確定するには、旧テストの各受入条件とRust側の実行テスト・CI収集を対応付ける追加調査が必要です。
