# R2-W14-W15 実行Summary

- Worker: Coordinator
- Attempt: 01
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-23T09:23:28Z

## 実行結果

[先行PR 7件](./20261223T083117Z-R2-W13-merge-coordinator-attempt-01.md)のマージ後、[Control Plane #213](https://github.com/awop-work/awop-ops/actions/runs/51284678955) と [Web #79](https://github.com/awop-work/awop-ops/actions/runs/51284696200) のStaging自動配布が成功した。今回新たに作成したPRはこの配布に含まれない。

R2-W14の通常作業2件とR2-W15の1件を受け入れた。実行単位の完了は259件中237件。通常作業7件、実機検証15件が残る。

## 変更Path

- [Web #80](https://github.com/awop-work/awop-web/pull/80) は `phase-2/r2-w14` から `develop`（`51f336758537`）へ提出した。Task詳細の [AWOP-17-10-C18](../../tickets/17-phase-2/AWOP-17-10-C18/20261223T084059Z-coordinator-attempt-01.md) は `ffcc6aecf675` と `067c27a21fd9`、改善解析画面の [AWOP-17-18-C18](../../tickets/17-phase-2/AWOP-17-18-C18/20261223T091047Z-coordinator-attempt-01.md) は `f242c2d495d1`。
- [Control Plane #214](https://github.com/awop-work/awop-control-plane/pull/214) は `phase-2/r2-w14` から `develop`（`8cf8bc487fad`）へ提出した。[AWOP-17-18-C17](../../tickets/17-phase-2/AWOP-17-18-C17/20261223T090122Z-coordinator-attempt-01.md) は `f451105c10a1`。検証受付、履歴の保存、集計と照会、復元時の除外処理を変更した。
- 仕様は `main`（`227201400a87`）を基に、`phase-2/r2-w14-docs` に `implementation-tasks/EXECUTION_ORDER.md`、第2フェーズの検証記録、親子5件のチケット、実行記録をまとめた。

## 検証

- AC-26では隔離したRunnerと模擬CLI、専用DBを使ったHTTP試験で命令と応答を受け渡した。Webの最終版で3回分の応答を再度描画し、未達と未確認は順に1件と1件、0件と1件、0件と0件になった。未解決項目はRunnerに渡った内容と一致し、再読込による指示送信は0件だった。
- AC-32では独立した検証記録を通常の受付で保存し、判定6件を使ってAPIの件数と画面を照合した。見逃しの根拠を1件取り消すと見逃し率は1件／2件から0件／1件へ、正誤確認済みは4件／5件から3件／5件へ変わった。未確認は1件／6件のままだった。分母が0件の場合は算出不可と表示した。
- PostgreSQL 16の専用DBで移行、権限変更との競合、再送、集計時点を確認した。移行前後の2世代で `pg_dump` と `pg_restore` を使い、削除済みプロジェクトの履歴を除外した後に外部キーを設定できた。実際のバックアップは使っていない。
- Webの最終版で `npm run typecheck`、`npm run test:ui`（936件）、変更箇所のESLintと `git diff --check` が成功した。Control Planeの通常試験174件は、ソケット作成が制限された1件を同じテスト実行ファイルで再確認して全件成功した。

## Findings

[構造レビュー](./20261223T091204Z-AWOP-17-R2-W15-structure-slot-1-attempt-01.md)で、送信応答の消失に続いて履歴の照会が失敗すると、再送に必要な操作IDを失うことが分かった。実際に同じ入力が別IDで送られることを画面試験で再現した。[修正後の再確認](../../tickets/17-phase-2/AWOP-17-10-C18-replay/20261223T092107Z-slot-1-attempt-01.md)では、結果が不明な間は過去の判定と入力欄を隠し、再照会だけでは書き込まない。受理済みなら再送せず、未受理なら本人の明示操作で同じIDと内容を使う。別途、同一画面での再送、2回続けて履歴取得に失敗した質問、Task・結果・プロジェクト状態・待機状態の変更を含む6件も合格した。

## Follow-up

R2-W14のAWOP-17-24は、AWOP-17-14の受け入れとAWOP-17-22-C4の実機確認を待つ。別ブラウザからの再指示と2台のRunnerによる改善提案も実機確認に残した。R2-W16のAWOP-17-25-C1は先行23件のうち21件が未完了のため、候補版を固定していない。
