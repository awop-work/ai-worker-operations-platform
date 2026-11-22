# AWOP テスト・CI軽量化のマージ

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`, `web`, `runner`, `protocol`, `spec`
- Updated At: 2026-11-21T16:45:59Z

## 実行結果

[軽量化の検証記録](20261121T160105Z-coordinator-test-ci-optimization-follow-up.md)の27 PRのうち26件を、既存設定に従いSquashマージした。

| リポジトリ | マージ先 | PR | マージ後の先端 |
| --- | --- | --- | --- |
| Control Plane | `develop` | #159、#161〜#168 | `d6d03da` |
| Web | `develop` | #54、#55 | `08b9f11` |
| Runner | `main` | #58〜#68 | `84ab9b8` |
| Protocol | `main` | #21 | `296bd65` |
| Docs | `main` | #257〜#259 | `e6ff488` |

## 検証

- 統合前にPRの対象ブランチ、検証済みのコミット、該当するCI結果を照合した。隔離したGitオブジェクト領域で予定順の `git merge-tree` に競合がないことを確認した。
- GitHubで26件すべての `MERGED` 状態と、5本のマージ先の先端を確認した。開始時点から増えたコミット数は、各リポジトリのマージ件数と一致した。
- 統合後のProtocol `main` の通常CIは成功。Runner `main` もUnit、Integration、ビルド、未署名配布検証がすべて成功し、ジョブの実行時間は5分31秒だった。 [Protocol CI](https://github.com/awop-work/awop-protocol/actions/runs/44925709654)・[Runner CI](https://github.com/awop-work/awop-runner/actions/runs/44925807428)

## Findings

- マージ方式は各リポジトリの既存設定で許可されたSquash。マージ済みのPRブランチにはGitHubの自動削除設定が適用された。各マージ先に対するデプロイやReleaseの起動条件はなかった。

## Follow-up

- Control Plane #160はオープン。手動Product DBが成功した構成には別作業のAWOP-07-10製品修正が含まれるため、取り込みを保留した。 [#160](https://github.com/awop-work/awop-control-plane/pull/160)
