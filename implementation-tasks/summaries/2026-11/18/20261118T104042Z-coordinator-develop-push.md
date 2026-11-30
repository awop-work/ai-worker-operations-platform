# AWOP の develop を GitHub に反映

- 担当 `coordinator`（手動実行）
- 結果 `completed`
- 対象リポジトリ `control-plane`、`web`
- 更新日時 `2026-11-18T10:40:42Z`

## 実行結果

[ローカルブランチ整理](./20261118T103638Z-coordinator-local-branch-cleanup.md)に続き、承認を受けて GitHub の `develop` を `main` と同じコミットに揃えた。

| リポジトリ | 旧 `develop` | 更新後の `develop` と `main` |
| --- | --- | --- |
| `control-plane` | `5c6416c` | `e093d39` |
| `web` | `4c61fc2` | `bf75211` |

## 変更Path

- GitHub 上の `refs/heads/develop` 2本。

## 検証

- `git ls-remote` で更新前の先端を照合し、旧 `develop` のコミットを明示した `git push --force-with-lease` を実行した。
- 更新後に `git ls-remote` で両リポジトリの `main` と `develop` が同じコミットを指すことを確認した。

## Findings

- 旧 `develop` は各ローカルリポジトリの `refs/awop-cleanup/develop-before-main-sync-20261118` に保存している。

## Follow-up

なし。
