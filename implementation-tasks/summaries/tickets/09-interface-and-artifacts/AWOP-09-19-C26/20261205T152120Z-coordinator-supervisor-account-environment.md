# AWOP-09-19-C26 通常起動のSupervisor環境

- Worker: Coordinator
- Attempt: 旧版とRust版の起動環境を比較し、実Codexの起動拒否を再現
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T15:21:20Z

## 実行結果

通常起動の任意AI Supervisorには、ホームディレクトリを参照できない互換性差がある。旧版は `spawn` で親の環境を引き継ぐ。Rustは環境を消去し、現行のSupervisor呼び出しでは `PATH`、`NODE_ENV`、`LC_ALL` だけを渡す。実Codexを同じ条件で起動すると、ホームディレクトリを見つけられず、提案を生成する前に終了した。

## 変更Path

- 製品ソースの変更なし。

## 検証

- `src/initial-analysis/semantic-supervisor.ts:23–39` の旧版起動と、`analysis/initial_impact.rs@185db2fc:146–205`、`cli_adapters/process_io.rs@4cbc7ab7:185–205,232–260` の通常起動を照合した。
- インストール済みCodexの `exec` に合成入力1件を標準入力で渡した。Runnerの起動と同じ環境変数と引数を使い、外側のsandboxで通信と利用者ディレクトリの読書きを禁止した。Codexはホームディレクトリ不明で終了コード1を返した。実設定や認証情報を読み取らず、外部サービスには接続していない。

## Findings

- 既存の通常起動には、登録済みアカウントのホームパスを受け取る `installed_home` とBundle構成時の照合がある。任意のSupervisor起動に渡す必要があるのはこの既存アカウントのパスで、親環境の一括継承は必要ない。子生成の有無と安全な停止は別に検証する。[プロセスの観測試験](20261205T151253Z-coordinator-pre-exec-observer-proof.md)

## Follow-up

- 登録済みのアカウントパスを当該Supervisorの起動だけに渡し、他の資格情報、任意の環境変数やRepository Pathが渡らないことを合成CLIで確認する。実AIサービスの動作と子を生成した処理の停止は引き続き未検証。
