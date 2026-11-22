# Control Plane の main 反映

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`, `spec`
- Updated At: 2026-11-21T18:12:55Z

## 実行結果

Control Planeの `develop` の `26d9455` を #170 で `main` へSquashマージした。開始時の `main` は `e093d39` で、差分は #158 のテスト整理、テスト・CI軽量化、#169 の子タスク受領修正を含む12コミット。マージ時の自動削除が `develop` に適用されないよう、同じコミットの一時ブランチをPRのheadにした。マージ後の `main` は `59972c7` で、`develop` と同じGitツリーを確認した。 [#170](https://github.com/awop-work/awop-control-plane/pull/170)

## 検証

- `develop` のツリーは、#160の通常CIと手動DB CIで検証したツリーと一致する。手動Product DBは78件成功、失敗・skip 0。 [#160の手動DB CI](https://github.com/awop-work/awop-control-plane/actions/runs/44930312306)
- #170の通常チェックとCritical DBが成功。 [#170のCI](https://github.com/awop-work/awop-control-plane/actions/runs/44932872634)
- 本番自動デプロイの通知が成功した。 [通知ワークフロー](https://github.com/awop-work/awop-control-plane/actions/runs/44933645135)
- 中央の本番デプロイはControl Planeの `59972c7` を対象にした。検証、計画、ソース照合、Prismaスキーマの検証は成功。本番設定の事前検証で停止し、ビルド・配備は未実行。 [本番デプロイ](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/44933659732)

## Findings

- 本番サーバーで `awop-control-plane` ユーザーとして 本番設定ファイル を読み取れるか確認する処理が失敗した。ファイルが存在しないのか、読み取り権限が不足しているのかは、実行結果から特定できない。 [事前検証の実装](https://github.com/awop-work/ai-worker-operations-platform/blob/e6ff488f5fade1b7929f708284205fcbde375423/deployment/production/remote-preflight.sh#L285-L292)

## Follow-up

- 本番設定ファイルの有無とサービスユーザーの読み取り権限を確認する必要がある。配備成功は未確認。
