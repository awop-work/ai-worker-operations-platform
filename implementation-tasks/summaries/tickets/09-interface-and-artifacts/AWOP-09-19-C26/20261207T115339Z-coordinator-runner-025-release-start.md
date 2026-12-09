# AWOP-09-19-C26 実行Summary

- Worker: `coordinator`
- Attempt: Runner 0.2.5の取り込みと署名ジョブ開始
- Outcome: `partial`
- Execution Repository: `runner`
- Updated At: 2026-12-07T11:53:39Z

## 実行結果

[PR #73](https://github.com/awop-work/awop-runner/pull/73)を `main` に取り込んだ。取り込み後の `ac3e22e8b25012547f91e5045f4f08b948560988` は検証済みの候補と同じGit tree `02e5adb462699cb3d3736aef3e621a2cf951f771`。この `main` を使って[Runner Release 0.2.5](https://github.com/awop-work/awop-runner/actions/runs/47813520122)を開始し、ビルド中と確認した。

## 変更Path

- 新規の編集なし。取り込み対象は[PRソース確定時の9ファイル](./20261207T113041Z-coordinator-runner-025-pr-source.md)。

## 検証

- [PR CI](https://github.com/awop-work/awop-runner/actions/runs/47810412385)でRustチェック、Unit、Integration、未署名配布物の検証がすべて成功した。
- マージ直前にPRのHEADと基準の `main` を照合し、取り込み後の親とGit treeをGitHubのコミット情報で確認した。
- 署名ジョブを起動する前に、対象コミットで同じ手動ジョブの実行がないことを確認した。

## Follow-up

- 署名・公証・成果物の保存を確認する。署名済みDMGを検証してMacを更新した後、Stagingで初期解析の停止とFinalizerの再接続を確認する。
