# review-g2-runner-retirement-pinned-027 実行Summary

- Task: review-g2-runner-retirement-pinned-027
- Worker: slot-1
- Attempt: 93a43b10-6cf5-4413-80d7-41d5c6ea5553
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-08T11:38:51.360Z

## 実行結果

現行のローカル構成では、Rust配布物のビルドと起動に旧TypeScript Runner本体の参照は確認されなかった。一方、Releaseの型検査とCIのUnit／Integrationテストは旧実装を直接参照しており、旧ソースを削除する前に整理が必要。指定コミット5375901は現在のHEADの祖先ではなく、作業ツリーをそのコミット上の変更として検証できないため、結果は部分的なレビューとする。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git merge-base --is-ancestor 5375901 HEAD: HEADは1699715a3367d5f2b5e7314d115b98911a1da718。5375901はHEADの祖先ではない。
- ローカルのworkflow、package設定、ビルド・起動・配布経路と5375901の該当ファイルを静的に確認: 読み取り専用で確認。契約に従いテスト、ビルド、外部接続は実行していない。

## Findings

- 報告（未検証）: 【観察：Release型検査】.github/workflows/runner-release.yml:128はnpm run typecheckを実行し、package.json:13からtsconfig.jsonのsrc/**/*.ts、native/**/*.ts、packaging/**/*.ts、distribution/**/*.tsを検査する。5375901でも同じ入口がある。旧Runnerソースを削除すると、このRelease検査の対象と依存関係を整理する必要がある。
- 報告（未検証）: 【観察：CI】.github/workflows/ci.yml:106はnpm run test:compile、116は.test-dist/tests/fixtures/run-unit-tests.js、127は.test-dist/tests/integration/*.test.js等を実行する。5375901にも同じ入口がある。例えばtests/integration/awop-09-02-git-notification-reconcile.test.ts:7は旧checkpoint、Git照合、Journal、再接続照合を直接importし、CIは同テストの存在を明示的に要求する。旧実装の削除だけではコンパイルまたは存在ゲートが成立しない。
- 報告（未検証）: 【観察：配布と起動】現行package.json:12,16-20はscripts/build-runner.sh、scripts/start-runner.sh、scripts/runner-release.shを入口とする。build-runner.shはRust実行ファイル、解析器、Swiftをビルドし、start-runner.shは検証済み配布物のbin/awop-runnerを実行する。xtask/src/assemble.rs:178-180,278-281とnative/runner-host.swift:29-33ではSwift HostからRustのawop-runner-runtimeへ到達する。5375901のpackage設定とbuild-runner.shにも同じ構成がある。現在のscripts/は未追跡であり、これを含むローカル状態の観察である。
- 報告（未検証）: 【境界】analyzers/typescript/bridge.ts:1とsrc/initial-analysis/static-code-graph.tsは許容されたTypeScript構文解析経路であり、analyzers/typescript/tsconfig.json:12が両者を指定する。xtask/src/assemble.rs:188-209はNode、TypeScript、解析器を配布物に含める。Swift Host、Keychain bridge、VM helperも旧TypeScript業務ロジックとは別に残す必要がある。native/runner-host.swiftの旧Node分岐はソースに存在するが、現行ビルドはAWOP_RUST_RUNNER_BUNDLEを指定する。
- 報告（未検証）: 【提案：最小の独立候補】Release workflowのnpm run typecheckを、旧Runner全体ではなく配布対象解析器の型検査に限定する候補を先に検討できる。scripts/build-runner.shは既に解析器専用tsconfigでコンパイルする。直接の前提は、Releaseでそのビルドが必須であることと、除外される型検査に維持すべき配布検査がないことを対象ファイルごとに確認し、候補SnapshotのRelease検証を実行すること。これは旧テストや旧ソース全体を削除する根拠にはならない。
- 報告（未検証）: 【未解決】旧Unit／Integrationゲートのどの個別テストを撤去できるかは、対応するRust側の検証とCI実行範囲をケース単位で照合する必要がある。特にGit通知照合テストの明示存在ゲートは独立した変更対象となる。今回、既存の機能受入主張の再検証は行っていない。

## Follow-up

- 5375901を基準とする正しい作業ツリーまたはその上の差分を指定し、候補SnapshotでRelease型検査と対象CIの実行結果を確認する。
