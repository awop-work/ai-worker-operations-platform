# R2-W02のマージと取り込み

- Worker: coordinator
- Attempt: 手動記録 01
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-15T06:06:23Z

## 実行結果

対象の7件をマージし、各作業ツリーを取り込み先の版に揃えた。[Control Plane #200](https://github.com/awop-work/awop-control-plane/pull/200) は古い共通ライブラリに戻るため、マージせず閉じた。ブランチは残した。

| PR | 取り込み先 | マージコミット |
| --- | --- | --- |
| [spec #289](https://github.com/awop-work/ai-worker-operations-platform/pull/289) | `main` | `93ca8888476d159730611b67a601125d3969a0ad` |
| [control-plane #202](https://github.com/awop-work/awop-control-plane/pull/202) | `develop` | `dfe9cd512cc3b872d8a4ae0dde359ce424417ecd` |
| [web #68](https://github.com/awop-work/awop-web/pull/68) | `develop` | `368fa29b9ea38d4e4be7b8a2ae9005166af4adeb` |
| [runner #82](https://github.com/awop-work/awop-runner/pull/82) | `main` | `5c7278ee03b8ea52c3143739af2003a4eff121b1` |
| [repository-map #4](https://github.com/awop-work/awop-repository-map/pull/4) | `main` | `2520ac868cc2b9ba1b8ac8230fb67e8734e4e4a7` |
| [workflow #4](https://github.com/awop-work/awop-workflow/pull/4) | `main` | `796ca30278c46006f011b891adf569f37645e2bd` |
| [protocol #30](https://github.com/awop-work/awop-protocol/pull/30) | `main` | `252293591e63eee71d6c1b0240617770003fa35a` |

## 変更Path

対象PRの変更ファイルのみ。マージ時の追加修正はない。

## 検証

- 7件とも開始時、マージ直後、`git pull --ff-only` 後の `git status --short --untracked-files=all` にステージ済み、未ステージ、未追跡の差分なし。取り込み後のHEAD、リモート追跡先、マージコミットが一致し、ファイルツリーは確認済みのPR先頭と一致した。
- Stagingへの通知は[サーバー](https://github.com/awop-work/awop-control-plane/actions/runs/49474746875)と[Web](https://github.com/awop-work/awop-web/actions/runs/49474806776)で成功。記録時点では[サーバー配布](https://github.com/awop-work/awop-ops/actions/runs/49474770933)と[Web配布](https://github.com/awop-work/awop-ops/actions/runs/49474827003)の最初の検証ジョブは実行環境の割り当て待ち。

## Findings

前回分を含めて4件が最初の検証ジョブで待機している。GitHubで配布グループが対象リポジトリとStagingのワークフローを許可していることを確認した。2026年12月15日06:12 UTCの照会では、グループ内でも組織全体でも指定ラベル `awop-staging-deploy` を持つRunnerは0件だった。StagingのDB移行とサービス更新は未確認。設定変更、手動配布、再起動、本番操作は行っていない。

## Follow-up

配布の結果と適用順を追跡する。新しいマップの保存処理を利用する環境では先に履歴のDB移行を適用する。依存はMap、Workflowの順に揃え、Control Planeでは採用した固定版で保存、履歴APIと画面の結合を再確認する。
