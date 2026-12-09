# AWOP-09-19-C26 実行Summary

- Worker: Coordinator
- Attempt: 実Codexを使った初期解析の正常完了と取消し
- Outcome: partial
- Execution Repository: runner、spec
- Updated At: 2026-12-07T07:40:41Z

## 実行結果

初期解析のCodex起動に、macOSの非rootプロセスに子の生成を許さない既存の起動処理を適用した。Runnerの所有グループの停止確認と親の回収は維持した。Git操作の監視では、子の停止を確認できなければ保留を維持する。

## 変更Path

- runner `crates/awop-runner/src/cli_adapters/process_io.rs`。元のファイルのGit blobは `69ce94a`、適用後は `4ee4b47`。
- spec `docs/migrations/rust/compatibility-matrix.md`。

## 検証

- Codex 0.174.0でRunnerの初期解析Supervisorを実行。隔離したホームとループバックの合成モデル応答を使い、修正前後ともモデル要求1件から相関付きの提案を検証できた。
- 同じ境界でモデル応答を保留したまま取消し。修正前は `ProcessStopUnconfirmed`、修正後は要求1件到達後に `ProcessStopped` となり、途中の提案は返らなかった。
- Runnerのライブラリ回帰は通常のテスト330件が成功した。同じバイナリでローカルUnixソケットを使う4件を許可された試験環境で再実行し、4件とも成功した。既存の停止記録、応答喪失後の再送、停止不明時の受領保留の各試験も成功した。実機専用の除外6件は別途実行対象。
- 変更ファイルの `rustfmt --check`、適用後の内容一致、Runnerの `git diff --check` を確認した。
- 修正を含むMac用arm64の未署名パッケージを仮バージョン `0.2.5` で組み立て、`runner-release.sh verify --distribution` が成功した。登録作業ツリーとビルド入力192ファイルを照合し、差分は隔離コピーのバージョン表記4ファイルだけだった。Rust Protocol固定先は `c0fc610`、Nodeは `24.22.3`、TypeScriptは `6.0.3`。マニフェストのSHA-256は `9f97dfe6b06031c2c86c6b407dc0496c8c211f88c24a879f5a2763fdcf12081e`。

## Findings

非rootの配布用Macと同じOSの処理を使った局所試験。モデル応答は合成で、署名済みRunnerとStagingをつないだ提案送信、停止結果の通知、再起動後の照合は未確認。

ローカル組立では、隔離コピーに既存のTypeScript解析ソースをそろえた。コンパイラ用の一時権限でネイティブ部品を生成し、配布検証が拒否した依存ディレクトリのシンボリックリンクは、同じTypeScript実体のコピーに置き換えた。仮バージョンは隔離コピーにのみ設定した。

## Follow-up

署名・Staging反映後に、初期解析の停止と結果通知を同じ実行で確認する。すでに停止保留となった実行は、停止状態と結果を照合してから扱う。
