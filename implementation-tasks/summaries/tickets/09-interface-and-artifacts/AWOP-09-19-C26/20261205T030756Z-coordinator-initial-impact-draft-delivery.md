# AWOP-09-19-C26 初期解析の影響提案を送信形式に対応

- Worker: coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T03:07:56Z

## 実行結果

初期解析の草案に `initialImpactProposal` がある場合、旧版と同じ項目順で出力する。送信時は、提案のプロジェクト、リポジトリ、解析、担当者、セッション、復元世代、コミット、Map版、草案ダイジェスト、結果IDを照合する。関係が解析対象に含まれない提案や、秘密情報・ローカル絶対パスを含む提案を拒否する。

## 変更Path

- `crates/awop-runner/src/analysis/draft.rs`
- `crates/awop-runner/src/analysis/handler.rs`
- `crates/awop-runner/src/transport/initial_analysis.rs`

## 検証

- `cargo test --locked --offline -j 2 -p awop-runner --lib analysis` の24件が成功。
- 旧形式の提案を含む草案、実送信側での本文の保持、同一セッションでの再送、別セッション・変更済みの提案の拒否を確認した。
- 対象のRust整形検査と `git diff --check` が成功。

## Findings

- 旧 `runner@84ab9b8` の `src/analysis/analysis-draft-parser.ts` が草案の末尾に提案を加え、`src/initial-analysis/semantic-supervisor.ts` が入力と出力の照合を行う。Control Planeの既存契約に合わせ、Runnerの送信前にも照合を適用した。
- [AWOP-09-19-C26](../../../../09-interface-and-artifacts/tickets/AWOP-09-19-C26-initial-analysis-runner-delivery.md) の今回のWorker報告には実装差分がなかった。送信形式と照合の修正をCoordinatorが行った。

## Follow-up

- 登録済みOwnerが設定したCLIを、旧版と同じ条件で通常の初期解析に接続する。CLIを使った新規提案の生成と署名済み配布版での検証が残る。
