# AWOP-09-19-C26 通常起動の初期解析に影響提案を接続

- Worker: coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-05T03:39:03Z

## 実行結果

通常起動の初期解析から、登録済みOwnerが指定したCodexで影響提案を作成する経路を接続した。旧版と同じ読み取り専用の実行方式を使い、解析対象のメタデータを標準入力で渡す。実行後に権限、セッション、リポジトリ紐付けを再照合し、検証済みの提案を草案に添えて保存する。同一命令の再送には保存した草案を使う。

## 変更Path

- `crates/awop-runner/src/analysis/{binding,draft,handler,initial_impact,mod}.rs`
- `crates/awop-runner/src/cli_adapters/process_io.rs`
- `crates/awop-runner/src/runtime.rs`
- `crates/awop-runner/src/runtime/initial_analysis.rs`

## 検証

- `cargo test --locked --offline -j 2 -p awop-runner --lib -- analysis cli_adapters::process_io::tests` は33件成功。2件は他の試験から子プロセスとして呼び出す補助ケースで、直接実行はignore指定。
- 通常の解析レーンを模擬CLIで実行し、提案を一度だけ生成して保存すること、初回の送信失敗後に同じ草案を再送することを確認した。
- 256 KiBの標準入力を実プロセスに渡した。出力がシンボリックリンク、ハードリンク、上限超過のファイルの場合に拒否することを確認した。
- `git diff --check` が成功。

## Findings

- `runner@84ab9b8` の `src/initial-analysis/semantic-supervisor.ts` と既存アダプターに沿い、設定なしでは従来の静的草案を使う。Claudeでの読み取り専用Supervisorは旧版どおり拒否する。
- Workerの2回目の報告で、旧版の256 KiBと現行の引数制限16 KiBの差を確認した。Coordinatorが既存の標準入力処理を使って[初期解析の通常経路](../../../../09-interface-and-artifacts/tickets/AWOP-09-19-C26-initial-analysis-runner-delivery.md)に接続した。

## Follow-up

- 実際のCodexサービスへの接続、署名済みRunnerの通常起動、Stagingとの接続は未検証。
