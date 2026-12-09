# Staging・本番の手動デプロイ撤去

中央リポジトリの `main` に [PR #263](https://github.com/awop-work/ai-worker-operations-platform/pull/263) をマージした。反映コミットは `eec7d3cb`。Staging・本番の手動起動コマンド、対象を選ぶ一括配布、G1-Aの手動起動、GitHub経由の手動昇格を撤去した。

Web と Control Plane のマージ通知は、従来の権限と `workflow_dispatch` を使う。中央の配布ワークフローは通知元リポジトリとフルSHAを必須とし、対応するブランチ上のコミットだけを配布する。既存の送信側が渡す `target` はリポジトリとの一致確認に使う。GitHub画面から同じ有効な入力を送った場合と自動通知は区別できない。`awop-ops` のVPS環境切替は変更対象外。

## 検証

- Web・Control Planeの現行の通知ワークフロー計4件と入力を照合。Stagingは対象名も送信し、本番はリポジトリとSHAだけを送信する。
- `npm run check:deployment` 成功。`npm run test:deployment` は128件成功、失敗・スキップ0件。[PRの配布CI](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/46363648410/job/141664222155)も成功した。
- マージ後のGitツリーは検証済みPRと一致。中央のマージコミットに対するStaging・本番の配布実行はともに0件。実環境への配布は今回の検証に含めていない。
