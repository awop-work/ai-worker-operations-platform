# awop-ops 作業ディレクトリの統合

- Worker: Coordinator
- Attempt: 手動
- Outcome: completed
- Execution Repository: awop-ops
- Updated At: 2026-12-10T01:11:43Z

## 実行結果

別に置いていたクローンを既存の運用ディレクトリに統合した。`main` は統合前と同じ `2fd9571`。手元の運用手順は `README.local.md` に改名し、関連するローカル文書の参照を更新した。

## 変更Path

このクローンの `.git/info/exclude` に手元専用の15項目を登録した。リポジトリの追跡ファイルは56件。コミット、push、配布は行っていない。

## 検証

- `git check-ignore` で既存の手元専用ファイルとディレクトリを配下まで確認し、追跡対象との重複は0件。
- `git status --short --untracked-files=all` と `git add --dry-run --all` はどちらも出力0件。
- 共有用の `make help` と手元用の `make ops-help` が成功。仕様リポジトリから使う `GNUmakefile` リンクの参照先も確認した。
