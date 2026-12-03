# AWOP-10-02 配布通知の対象選択をRustへ移植

- Worker: Coordinator
- Attempt: a3f45e1a-9e5c-4e99-bee7-e2938f9e7c1f の追加検証
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-03T14:14:18Z

## 実行結果

Stagingと本番の配布対象を選ぶplanが、既存のRust CLIを使用するようになった。正規の通知で一件だけを選び、不正なSHA・未知のRepository・対象hintと通知元の不一致を拒否する。旧TypeScriptの呼び出しと実装は除去された。

## 変更Path

- 検証のみ。差分はWorkerの実行記録を参照。

## 検証

- Workerの現行作業ツリーでRust CLI試験5件、両Workflowの通知を確認する契約試験13件が成功した。
- Coordinatorが同じ作業ツリーで `clean-deploy.test.js` を再実行し、72件成功、失敗・スキップ0件。約220秒で完走した。
- `npm run check:deployment` で両環境の設定を確認した。`git diff --check` は成功した。

## Follow-up

- 実際のGitHub Actionsと配布先での結果は未確認。
