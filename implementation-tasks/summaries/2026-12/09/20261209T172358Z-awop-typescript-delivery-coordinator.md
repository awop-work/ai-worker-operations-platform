# AWOPの未コミット差分の取り込み

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `spec`, `control-plane`, `runner`, `web`, `protocol`
- Updated At: 2026-12-09T17:23:58Z

## 取り込み結果

| リポジトリ | main | develop |
| --- | --- | --- |
| 仕様 | [#274](https://github.com/awop-work/ai-worker-operations-platform/pull/274) | — |
| Control Plane | [#192](https://github.com/awop-work/awop-control-plane/pull/192) | [#190](https://github.com/awop-work/awop-control-plane/pull/190) |
| Runner | [#78](https://github.com/awop-work/awop-runner/pull/78) | — |
| Web | [#61](https://github.com/awop-work/awop-web/pull/61) | [#60](https://github.com/awop-work/awop-web/pull/60) |
| Protocol | [#26](https://github.com/awop-work/awop-protocol/pull/26) | — |

開始時の未コミット差分をすべて取り込んだ。Control Planeの前回昇格はsquashマージだったため、今回の昇格は合意された `develop` と同一ツリーで作り直した。#192のRust検査・実DB試験・リリースビルドが通過した。表のその他のPRもCIが成功した。

各PR用worktreeの初期状態を記録し、PR作成後とマージ後の `git status --short --untracked-files=all` が空であることを確認した。元の5作業ツリーも取り込み済み版に揃え、差分がないことを確認した。未使用の `.next` 3個と `node_modules` 5個を削除した。

## 自動配布

| コンポーネント | Staging | 本番 |
| --- | --- | --- |
| Web | [queued](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/48357833317) | [queued](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/48357954378) |
| Control Plane | [queued](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/48358032237) | [queued](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/48361110499) |

中央リポジトリに配布用self-hosted runnerの割り当てがなく、配布ジョブは開始待ち。実環境への反映とSmoke Testは未確認。
