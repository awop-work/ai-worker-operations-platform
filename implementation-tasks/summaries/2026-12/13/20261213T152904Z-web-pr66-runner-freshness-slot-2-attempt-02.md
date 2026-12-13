# web-pr66-runner-freshness 実行Summary

- Task: web-pr66-runner-freshness
- Worker: slot-2
- Attempt: 72a7c6d4-aea9-42c1-ba73-535d7b69eb76
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-12-13T15:29:04.613Z

## 実行結果

読み取り専用の照合を完了しました。担当2ファイルは試行1と統合コピーで一致し、先行検証で未実行だった描画用コンパイルもCoordinatorが成功を確認しています。追加4件で扱う到着順の修正は確認できましたが、再表示GETが5秒後のポーリング開始をまたぐ場合に新しい結果を破棄する経路が残っています。

## 変更Path

- なし

## 検証

- git hash-object src/app/current-user/RunnerAvailabilityControl.tsx tests/current-user/interaction.integration.test.ts: 今回成功。順に82aa6c3d21821c5b0a72298869a415a0727fccc0、1f8f275be9a2d6b92e3b54cb3beae5cf93157e00で指定値と一致。
- git diff --check -- src/app/current-user/RunnerAvailabilityControl.tsx tests/current-user/interaction.integration.test.ts: 今回成功。空白エラーなし。
- cmp（担当2ファイルと初回専用コピー・統合コピーの比較）: 今回成功。4比較すべて一致。
- git diff -- src/app/current-user/RunnerAvailabilityControl.tsx tests/current-user/interaction.integration.test.ts: 今回、実差分と要件、R35・R37、試行1のSummaryを照合。新しいGETの先着・後着、古いGET、予約済みリトライ、操作排他、通知、409再取得、表示周期の処理と試験を確認。
- npm run typecheck: 試行1で成功。今回は再実行なし。
- ./node_modules/.bin/tsc -p tsconfig.test.json: 試行1で修正前後とも成功。今回は再実行なし。
- ./node_modules/.bin/tsc -p tsconfig.test-render.json: 試行1では承認要求失敗により未起動。Coordinatorが統合コピーで実行し、終了0と描画用テスト4点の出力を確認済み。今回は再実行なし。
- node --loader ./dist-test/tests/project-dashboard/render-loader.js --test dist-test/tests/current-user/interaction.integration.test.js: 試行1で修正前は73件中69件成功、新規4件失敗。修正後は開閉14件を含む73件成功、失敗・スキップ各0件。今回は再実行なし。
- ./node_modules/.bin/eslint src/app/current-user/RunnerAvailabilityControl.tsx tests/current-user/interaction.integration.test.ts: 試行1で成功。今回は再実行なし。

## Findings

- 報告（未検証）: RunnerAvailabilityControl.tsx 87・113–114・138行では、更新成功後に5秒周期のポーリングが開始するとreadSequenceが進み、未完の再表示GETは更新成功より新しいversionでも破棄されます。例えば更新成功がversion 9、再表示GETがversion 10で、5秒後に開始したpollが未完の間に再表示GETが届くと、表示と次のPOSTはversion 9のままです。静的確認による指摘で、実行再現は行っていません。
- 報告（未検証）: interaction.integration.test.ts 1008–1022行の追加試験は再表示GETを完了させてから4,999ms進めるため、この到着順を検証していません。通常の両到着順では状態・ボタン・次のPOSTの版を検証しています。
- 報告（未検証）: 試行1の描画用コンパイル未実行は統合検証で補足済みです。今回の変更、再ビルド、外部接続、コミットはありません。

## Follow-up

- 同一Runnerで再表示GETが5秒後のpoll開始をまたぎ、poll応答より先に新しい版を返す場合について、受入条件1に照らして修正と回帰試験を検討してください。
