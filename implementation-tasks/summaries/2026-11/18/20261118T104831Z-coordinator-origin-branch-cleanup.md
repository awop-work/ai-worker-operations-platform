# AWOP の origin ブランチ整理

- 担当 `coordinator`（手動実行）
- 結果 `completed`
- 対象リポジトリ `spec`、`control-plane`、`protocol`、`runner`、`web`
- 更新日時 `2026-11-18T10:48:31Z`

## 実行結果

[ローカルブランチ整理](./20261118T103638Z-coordinator-local-branch-cleanup.md)に続き、承認を受けて GitHub のブランチを照合した。登録5リポジトリの `refactor/awop-10-35-consolidated` はすでに削除されていた。

## 変更Path

- `protocol` の `refs/heads/refactor/protocol-contract-boundaries-20261022` を削除した。元のコミット `b552ec4` はローカルの `refs/awop-cleanup/refactoring-pr-20261118` の履歴に残っている。

## 検証

- GitHub で対象ブランチの先端、保護設定、進行中の PR を確認した。旧先端 `b552ec4` を指定した `git push --force-with-lease` で削除した。
- 削除後は `git ls-remote --refs --heads origin` で、承認対象6本がすべて GitHub にないことを確認した。

## Findings

- Control Plane に残る `fix/pr146-open-human-gate-done-fence-20261009` と `integration/main-into-develop-release-20261009` は、進行中の PR #147 と #150 で使われている。
