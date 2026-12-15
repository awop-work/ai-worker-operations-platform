# R2-W01のマージと取り込み

- Worker: coordinator
- Attempt: 手動記録 01
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-15T02:00:43Z

## 実行結果

対象の9件をマージし、各リポジトリの対象ブランチを取り込み済みの版に揃えた。Control Plane #200は対象外。

| PR | 取り込み先 | マージコミット |
| --- | --- | --- |
| [protocol #29](https://github.com/awop-work/awop-protocol/pull/29) | `main` | `1a96ddc2e90007240b365169da00ab79cc82237d` |
| [project-access #2](https://github.com/awop-work/awop-project-access/pull/2) | `main` | `fda0be20f2ef774b920a89d2461cbe5b6b775137` |
| [workflow #3](https://github.com/awop-work/awop-workflow/pull/3) | `main` | `ca69cba3bb9b3f0a8cde37a6db4fbc03a497db36` |
| [spec #288](https://github.com/awop-work/ai-worker-operations-platform/pull/288) | `main` | `9e4b71beceec0df62d20cb1a8abd9c8513f34db0` |
| [control-plane #201](https://github.com/awop-work/awop-control-plane/pull/201) | `develop` | `c133002969051fd67db892751fc734127f1431d2` |
| [runner #81](https://github.com/awop-work/awop-runner/pull/81) | `main` | `37d5566466662380b4dd0ea2ab0ebe10e485539d` |
| [web #67](https://github.com/awop-work/awop-web/pull/67) | `develop` | `49e9ed5867ce811e1755faa60f7808375cfebc94` |
| [repository-map #3](https://github.com/awop-work/awop-repository-map/pull/3) | `main` | `acac30e9cc94f41fce6f760409ea952d0d4525aa` |
| [ops #6](https://github.com/awop-work/awop-ops/pull/6) | `main` | `f536315e37a71486e6d8b1282246253992eeceaf` |

## 変更Path

- 各PRの変更ファイル。マージ時の追加修正はなし。

## 検証

- 9件とも開始時、マージ直後、`git pull --ff-only` 後に `git status --short --untracked-files=all` でステージ済み・未ステージ・未追跡の差分がないことを確認した。取り込み後のHEAD、リモート追跡先、マージコミットが一致した。
- Control PlaneとWebのStaging配布通知が成功した。GitHub Actionsで[サーバーの配布](https://github.com/awop-work/awop-ops/actions/runs/49435499629)と[Webの配布](https://github.com/awop-work/awop-ops/actions/runs/49438260257)を確認した時点では、両方とも最初の検証ジョブが実行待ちだった。

## Findings

マージとローカルへの取り込みは完了した。配布先のDB移行やサービスの更新は未確認。本番操作、手動での再配布、実行環境の再起動は行っていない。

## Follow-up

配布の成否を各実行の結果で確認する。担当変更の契約を利用する側の固定版は[結合記録](../../tickets/17-phase-2/AWOP-17-01/20261215T020043Z-coordinator-attempt-04.md)に記載した。
