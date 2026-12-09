# AWOP-09-19-C26 macOSの初期解析プロセス制限

- Worker: Coordinator
- Attempt: macOSで読取専用Gitと同梱解析器の起動・終了を検証
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-05T12:38:22Z

## 実行結果

macOS Darwin 25.6.0 arm64の非特権ユーザーで、子プロセスのソフト・ハード制限 `RLIMIT_NPROC` を0に設定してから対象プログラムに引き継いだ。対照では `fork` と `posix_spawn` が成功し、制限下ではいずれも `EAGAIN` になった。同梱Nodeの子プロセス起動も同じ理由で失敗し、制限を継承したプロセスからハード制限を上げられなかった。

## 変更Path

- 製品コードの変更なし。

## 検証

- 一つの合成Gitリポジトリで、ルート・Origin・Branchの確認と、Commit・Tree・ファイルの読取を無制限と制限下で実行した。6操作とも終了コード0で標準出力が一致した。
- 同梱Node 0.2.1配布物の実体（SHA-256先頭 `1c83f0b74992`）と同梱TypeScript解析器を使い、単一ソースと2ソースの参照を確認した。2入力とも解析結果のJSONがバイト単位で一致した。実行後のハッシュ表示が手元Pythonで使えず、バイナリのハッシュは別コマンドで確認した。
- 上の制限を適用して起動した試験用Nodeが実行に入ったことを標準出力で照合した。所有するprocess groupへSIGTERMを送り、以後の出力がなく、直接の子を回収できた。

## Findings

- 制限は実行対象に引き継がれ、今回のGit操作と同梱解析器に必要な処理は完了した。製品の `ProcessGroup::start_cli` への組み込みと、制限を適用できない場合の判定はまだ試験していない。
- 任意のSupervisorには今回の制限を適用していない。CLIが子プロセスを必要とする場合の影響は未確認。

## Follow-up

- 固定の初期解析Git・解析器で、起動成功と制限適用が同時に確認できた場合だけ、停止判定の根拠に使う。既存の所有process groupの終了・回収も確認する。任意のSupervisorは別途停止を検証する。
