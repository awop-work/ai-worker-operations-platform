# AWOP-17-10-C18 実行Summary

- Worker: Coordinator
- Attempt: 01
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-12-23T08:40:59Z

## 実行結果

Web `ffcc6aecf675` を受け入れた。未達の修正箇所と、未確認のまま残っている調査事項をTask詳細で分け、古い判定を現行の指示に使えないようにした。

## 変更Path

- awop-web の `src/app/project-dashboard/project-dashboard.tsx`、`src/app/project-dashboard/task-repairs.tsx`、`tests/project-dashboard/render.integration.test.tsx`

## 検証

- AC-26。Control Plane `8cf8bc487fad` のHTTPハンドラーと専用PostgreSQLを使った。操作の拒否を未達、保存内容の確認を未確認とし、保存直後の応答を破棄して同じ内容を並行再送した。判定は重複せず、異なる内容の再送は拒否された。閲覧権限を外すと履歴は404になった。
- Runner `59936ba687d4` の隔離試験で、確定した命令と履歴を照合し、模擬CLIに渡った理由・参照先・調査内容・不足分・次の確認を保存した。HTTPの応答と命令をテスト間で受け渡し、実際の履歴3回分をWebの描画試験に入力した。未達と未確認の件数は順に1件と1件、0件と1件、0件と0件。表示とCLIの内容は一致し、履歴取得3回に対して実行指示は0回だった。追加の調査だけでは修正回数は増えず、再評価後に古い結果は受理されなかった。
- 第2回の `npm run test:ui` は924件合格。型検査、変更箇所のlint、`git diff --check` も合格。別途、送信直前の404、復旧中の履歴、再承認前の旧形式履歴、照会応答の遅延を再現し、修正後の表示と送信件数を確認した。

## Findings

初回の画面試験だけでは、権限失効時にタイトルが残るケースなど4件を検出できなかった。4件の回帰試験を追加し、通常の上限待機で本人の操作が可能なことも確かめた。

## Follow-up

別ブラウザからの再指示はAWOP-17-10-C6の実機確認に残した。
