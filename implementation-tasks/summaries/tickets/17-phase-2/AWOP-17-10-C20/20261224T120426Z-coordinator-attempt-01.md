# AWOP-17-10-C20 実行Summary

- Worker: Coordinator
- Attempt: 01
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-12-24T12:04:26Z

## 実行結果

[Web #80の再レビュー](https://github.com/awop-work/awop-web/pull/80#pullrequestreview-6495672435)で指摘された重複送信を再現し、[修正コミット](https://github.com/awop-work/awop-web/commit/8edb08000318b6896c6c3791f3184feb050fafd2)で解消を確認した。[仕様 #302の再レビュー](https://github.com/awop-work/ai-worker-operations-platform/pull/302#pullrequestreview-6495672092)を受けてC19の3条件も再確認し、C19、C20ともに完了と判定した。

## 変更Path

- awop-web の `src/app/project-dashboard/task-repairs.tsx`
- awop-web の `tests/project-dashboard/render.integration.test.tsx`

## 検証

- 修正前の `5cdd68137b68` で質問、訂正、実行指示の応答を保留し、「提出先と結果を再読み込み」によるTask取得に503を返した。応答を失ってから画面を戻すと、3種類とも同じ内容の再入力で操作IDだけが変わった。画面を先に戻すと、初回と手動再送の計6通りで応答待ちの間にもう1件送信できた。
- [実装時の検証](./20261224T120010Z-slot-1-attempt-01.md)では回帰試験を13件追加した。修正後はTask詳細が送信開始時から操作とその応答待ちを管理する。表示を先に戻した6通りで追加送信は0件。応答を失った後は再照合し、本人が再送を選んだ場合だけ、元の操作ID、種類、結果ID、本文、送信先を含む同一のリクエストを送った。
- PRの差分だけを適用し、合成データによる独立の描画試験145件が成功した。成功、受理済み、拒否、本人・担当者・権限・対象・契約・結果の変更後に古い再送操作は残らなかった。別のTaskで入力した内容を古い応答が上書きすることもなかった。
- [C19の試験](../AWOP-17-10-C19/20261224T112739Z-coordinator-attempt-01.md)のうち、履歴、担当者、Project状態、Task詳細、契約変更の再照会を含む203件を再実行し、すべて成功した。再確認・再読み込みだけでは送信が増えず、一時障害と確定した拒否を区別できた。
- `npm run check` と `git diff --check` が成功した。通常93件、UI 967件は失敗・スキップともに0件。型検査、ビルド、[GitHubの検査](https://github.com/awop-work/awop-web/actions/runs/51580872269/job/159422321031)も成功した。Lintの警告14件は変更前と同じで、今回の2ファイルに警告はない。

## Findings

- 担当者の解除と再設定を同じ表示のまま続けると、描画試験用の模擬処理がコメント欄で停止した。修正前に送信を一切行わない場合も同様だった。担当解除後に詳細を再取得してから元の担当に戻す4通りで、以前の入力と再送操作が復活しないことを確認した。

## Follow-up

操作を引き継ぐ範囲は同じ本人・Project・Taskの詳細画面内に限る。表示を作り直した後に成功が確定すると詳細を再取得し、以前の表示に対する質問・訂正の回答本文は復元しない。実ブラウザ、Staging、AWOP-17-24の通信断は今回の判定に含めていない。
