# AWOP-17-10-C19 実行Summary

- Worker: Coordinator
- Attempt: 01
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-12-24T11:27:39Z

## 実行結果

[Web #80の指摘](https://github.com/awop-work/awop-web/pull/80#pullrequestreview-6476720936)を再現し、[修正コミット](https://github.com/awop-work/awop-web/commit/5cdd68137b6824db6b24710deb8cadf36e1cdb09)でC19の3条件を確認した。[仕様 #302の指摘](https://github.com/awop-work/ai-worker-operations-platform/pull/302#pullrequestreview-6476720098)を受けてC18の完了条件も再確認し、両チケットを完了と判定した。

## 変更Path

- awop-web の `src/app/project-dashboard/` 配下の `project-dashboard.tsx`、`task-repairs.tsx`、`task-changes.tsx`、`project-dashboard-api.ts`、`task-work-api.ts`
- `src/browser/api-client.ts`、`tests/project-dashboard/render.integration.test.tsx`

## 検証

- 修正前のWeb `067c27a21fd9` で送信後の応答を失わせ、担当者、Project状態、Task詳細、契約変更の照会をそれぞれ503にした。4経路とも、復旧後に同じ内容を入力しても操作IDだけが変わった。
- 修正後の `5cdd68137b68` では、上記4経路と履歴の照会を対象に、合成データで質問・訂正・実行指示を操作した。通信断、408、429、5xx、本文の受信中断、詳細の再表示、応答順の逆転を含む独立の描画試験は `node --test` で203件すべて成功した。再確認と再読み込みでは送信が増えず、本人が明示的に再送したときだけ操作ID・対象結果・種類・本文を含むリクエスト全体が初回と一致した。受理済みの指示は再送されなかった。
- 権限失効、本人・担当者・対象・契約・結果の変更を確認すると保留を破棄し、遅れて届いた応答で以前の内容が再表示されないことを確かめた。別途、Project状態の応答を調べる13件も型検査と `node --test` に合格した。正常な200・403の戻り値を維持し、403の本文が途切れても拒否を優先した。
- PR用の作業ツリーで `npm run check` と `git diff --check` が成功した。通常93件とUI 954件は失敗・スキップともに0件。型検査と本番ビルドも成功した。Lintは変更外の既存警告14件のみ。[GitHubの検査](https://github.com/awop-work/awop-web/actions/runs/51574133057/job/159399816270)も成功した。

## Findings

- [初回](./20261224T104043Z-slot-1-attempt-01.md)は契約変更の二重照会で保留を失う例が残った。[2回目](./20261224T105304Z-slot-1-attempt-02.md)は通常の照会を共用したが、成功応答の本文だけが途切れると一時障害と認識できなかった。[3回目](./20261224T105712Z-slot-1-attempt-03.md)でこれを修正した。初回に別の作業差分を含む環境で失敗した招待画面の13件は、PRの差分だけを含む環境ではすべて成功した。
- C18の未達・未確認の区別、再評価、閲覧権限を失った後の非表示をWebの回帰試験で確認した。保存と次の指示の照合には[C18の専用DB・模擬CLIの記録](../AWOP-17-10-C18/20261223T084059Z-coordinator-attempt-01.md)を使った。Control Planeの `crates/awop-control-plane/src/task_repair.rs` は当時の `8cf8bc487fad` と #214 の `f451105c10a1` で一致する。履歴は報告と実行指示に限られるため、質問と訂正の照合には元の操作IDが必要になる。

## Follow-up

保留の引き継ぎは同じ詳細画面内に限る。補足の実ブラウザ試験はローカル環境への初回送信を確認できず、完了判定の根拠には含めていない。別ブラウザからの再指示や、AWOP-17-24のStagingでの通信断は今回の対象外。
