# AWOP-10-02 実行Summary

- Worker: `coordinator`
- Attempt: WebのProtocol固定先の反映とStaging配布前検査
- Outcome: `partial`
- Execution Repository: `web`、`spec`
- Updated At: 2026-12-07T13:40:55Z

## 実行結果

WebのProtocol固定先をRust Control Plane・Runnerと同じ `c0fc610` に揃えた。[Web PR #58](https://github.com/awop-work/awop-web/pull/58)の通常CIが成功し、`develop` の `68adf446fa8f62ad686fc119093577ebbbd7f5d4` に取り込んだ。マージコミットのGit treeは検証時と同一。Stagingへの配布前検査も同じWebソースで成功した。

## 変更Path

- webの `package.json`、`package-lock.json`。Protocolの固定先3か所。
- specの `docs/migrations/rust/compatibility-matrix.md`。

## 検証

- [Web CI](https://github.com/awop-work/awop-web/actions/runs/47823050565)で依存取得と `npm run check` に成功した。取り込み後のGit tree `bd83ff5ab75d7c5143544d7e6d295578484c0631` と親 `b6fecf20` を確認した。
- [Webのマージ通知](https://github.com/awop-work/awop-web/actions/runs/47823892215)は成功した。[中央Deploy Staging](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/47823920282)はvalidateが待機し続け、リポジトリRunnerと利用可能な組織Runner groupが各0件だった。待機中の当該配布だけを取り消し、終端状態を確認した。
- 中央Workflow `68291e3` とマージ済みWebの同じGit treeを使った。既存イメージから取得したLinux amd64 Node.js 24.22.3と、Macの既存SSHでStagingのWeb配布前検査に成功した。

## Follow-up

- 中央Workflowと同じLinux向けWeb成果物のビルド・検証、Webサービスへの反映とHealth確認。Rust Control Planeの稼働版とDBはWeb更新の対象外。
