# web-pr66-runner-freshness 実行Summary

- Task: web-pr66-runner-freshness
- Worker: slot-2
- Attempt: 2ef485b4-4370-4ee4-b876-3aa9b74d7122
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-12-13T15:25:48.822Z

## 実行結果

同一Runnerの再表示時にGETと更新成功がどちらから届いても、新しい版の状態・操作ボタン・次のPOSTのexpectedVersionを維持するよう修正しました。追加した回帰テスト4件は修正前に失敗し、修正後は関連73件すべて成功しました。描画用型検査のみ承認リクエストが拒否され、未検証です。

## 変更Path

- src/app/current-user/RunnerAvailabilityControl.tsx
- tests/current-user/interaction.integration.test.ts

## 検証

- npm run typecheck: 成功。専用コピーで型エラーなし。
- ./node_modules/.bin/tsc -p tsconfig.test.json: 成功。修正前と修正後に実行。
- ./node_modules/.bin/tsc -p tsconfig.test-render.json: 実行不可。修正前と修正後の両方で自動承認リクエストが拒否されました。理由は approval request failed で、検査プロセスは起動していません。
- node --loader ./dist-test/tests/project-dashboard/render-loader.js --test dist-test/tests/current-user/interaction.integration.test.js: 修正前は73件中69件成功、新規4件失敗。修正後は73件成功、失敗・スキップ各0件。開閉14件を含みます。
- ./node_modules/.bin/eslint src/app/current-user/RunnerAvailabilityControl.tsx tests/current-user/interaction.integration.test.ts: 成功。指摘なし。
- git diff --check: 成功。差分の空白エラーなし。
- cmp（担当2ファイルと専用コピーの比較）: 成功。検証対象とリポジトリ本体の2ファイルが一致しました。

## Findings

- 報告（未検証）: 更新成功時に再表示GETを一律に取り消していたため、先着した新しいGETは上書きされ、後着した新しいGETは破棄されていました。
- 報告（未検証）: 再表示時の競合に限ってversionを比較し、進行中のGETは維持します。更新成功後の古いGET、失敗応答、予約済みリトライによる巻き戻しを防ぎます。
- 報告（未検証）: 一時停止・再開の両方で新しいGETの先着と後着を検証しました。4,999ms時点まで追加GETがなく、次の明示操作が最新versionを使用し、5秒時点でポーリングすることを確認しました。
- 報告（未検証）: 既存の操作ロック、通知、409再取得、非表示中の取得停止、別Runner・Projectへの遅延応答抑止の関連テストも成功しました。実APIと実ブラウザは今回の検証対象外です。
- 報告（未検証）: 指定ブランチのe5cbe353を基点に担当2ファイルだけを変更しました。ステージ、コミット、外部接続は行っていません。

## Follow-up

- 承認可能な環境またはCIで ./node_modules/.bin/tsc -p tsconfig.test-render.json を実行し、描画用型検査を確認してください。
