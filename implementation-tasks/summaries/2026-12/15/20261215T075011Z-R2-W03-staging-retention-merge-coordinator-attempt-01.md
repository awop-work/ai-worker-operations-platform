# Stagingの旧版整理を運用リポジトリに取り込み

- Worker: coordinator
- Attempt: 手動記録 01
- Outcome: completed
- Execution Repository: ops
- Updated At: 2026-12-15T07:50:11Z

## 実行結果

利用者の指定により、[配布成功後の旧版整理](./20261215T073554Z-R2-W03-staging-retention-coordinator-attempt-01.md)をPRを経由せずに `awop-ops` の `main` へ直接マージした。基点 `f536315e37` から [`c290171917`](https://github.com/awop-work/awop-ops/commit/c2901719170f682f27dc7d2892d450c184177553) への早送りで、GitHubに送信したのは `main` の1コミットだけ。

## 変更Path

`deployment/staging/` の手順書、配布、導入、旧版整理、構文検査の5ファイルと `tools/awop-ops/tests/staging_retention.rs`。本番用の処理、共有の検証スクリプトとワークフローの変更はない。

## 検証

- 開始時に `git status --short --untracked-files=all` で対象の未ステージ4件と未追跡2件だけを確認した。ステージ済みは0件。作業ブランチでのコミット後、マージ直後、送信後、元の作業ブランチを同じ版に揃えた後はいずれも出力なし。
- `git diff --check` に合格。ファイルの内容は配布試験45件と追加の隔離試験4件に合格したときの差分 `45e4faa4676b` と一致した。PRで起動するGitHub Actionsの検査は今回は実行していない。
- `git ls-remote` でGitHubの `main` が対象コミットを指すことを確認した。ローカルの `main`、`origin/main`、`phase-2/r2-w03` も同じ版。

## Findings

運用リポジトリへの取り込みは完了した。マージ時に配布処理は起動しておらず、Stagingの旧版は削除していない。

## Follow-up

[配布用Runnerの分離と検証記録の保護](./20261215T072549Z-R2-W02-staging-deployment-coordinator-attempt-01.md)が未完了のため、配布の保留を維持する。旧版の整理はこの変更を含む配布処理が成功した後に、その時点での条件を確認して行う。
