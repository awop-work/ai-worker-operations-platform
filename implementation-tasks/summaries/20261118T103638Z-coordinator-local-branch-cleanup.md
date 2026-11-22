# AWOP のローカルブランチ整理

- 担当 `coordinator`（手動実行）
- 結果 `completed`
- 対象リポジトリ `control-plane`、`protocol`、`runner`、`web`
- 更新日時 `2026-11-18T10:36:38Z`

## 実行結果

統合済みのローカルブランチを各リポジトリから2本ずつ削除した。

| リポジトリ | 削除したブランチ | 整理後 |
| --- | --- | --- |
| `control-plane` | `refactor/awop-10-35-consolidated`、`refactor/ci-optimization-20261022` | `main` と `develop` は `e093d39` |
| `protocol` | `refactor/awop-10-35-consolidated`、`refactor/protocol-contract-boundaries-20261022` | `main` は `1baed91` |
| `runner` | `refactor/awop-10-35-consolidated`、`refactor/ci-optimization-20261022` | `main` は `8b19f23` |
| `web` | `refactor/awop-10-35-consolidated`、`refactor/web-ci-compilation-20261023` | `main` と `develop` は `bf75211` |

## 変更Path

- 対象4リポジトリの変更はローカルの Git 参照と、`develop` をチェックアウトしていた2つの作業ツリーの更新。リモート操作は未実施。

## 検証

- `git rev-parse` で `control-plane` と `web` の `main` と `develop` が同じコミットを指すことを確認した。
- `git for-each-ref` で各リポジトリのローカル参照を確認した。4リポジトリの主作業ツリーは `git status --porcelain` で差分がなく、`git diff --check` は成功した。

## Findings

- 同期前の `develop` は両リポジトリの `refs/awop-cleanup/develop-before-main-sync-20261118` に保存した。旧先端は `control-plane` が `5c6416c`、`web` が `4c61fc2`。
- `protocol` の `refactor/ci-optimization-20261022` は作業ツリーに未コミットの変更があるため保持した。

## Follow-up

なし。
