# ローカル開発・文書検査ツールの移設元を整理

Coordinatorが仕様リポジトリで実施し、2026-12-10 06:58 UTCに完了した。[PR #278](https://github.com/awop-work/ai-worker-operations-platform/pull/278) を `main` にマージし、通常の作業ツリーにも `873e8fa0` を反映した。

## 変更

- 移設先の `awop-ops` で対応するファイルを確認し、仕様リポジトリのMakefile、PostgreSQLのCompose定義・初期化SQL、運用CLIとNode.js・Cargo設定など26ファイルを削除した。通常の作業ツリーから旧CLIのCargoビルドキャッシュも除いた。
- README、Agent作業規約、リポジトリ境界、DB手順、決定事項の文書検査手順など、仕様リポジトリ内の文書10件を更新した。ローカル開発と文書検査の実行場所は `awop-ops` のルート。

## 検証

- `awop-ops` の `npm run local:test` と `make help` が成功した。起動・DBテストのMakeターゲットはドライランで解決し、PostgreSQLのCompose設定はダミー値で静的検査した。隔離したディレクトリで `local-configure` の初回実行と再実行に成功した。
- 文書検査3件は変更前から終了コード1。旧CLI、移設先の既定パス、変更後の仕様作業ツリーを明示した場合で、終了コードと出力が一致した。文書10件の相対リンク43件と `git diff --check` が通った。
- GitHubのPRチェックは0件。PR作成後とマージ後のPR用作業ツリーには差分なし。通常の `main` には開始時の未追跡Summary 11件を保全し、今回の記録を加えた。

## 残る案内

Control PlaneとWebのREADMEには、開発用Makefileの実行場所を「中央」とする記述が残る。仕様リポジトリの手順は `awop-ops` を指している。
