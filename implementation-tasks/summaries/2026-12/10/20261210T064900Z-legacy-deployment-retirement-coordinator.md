# 仕様リポジトリの旧配布経路を廃止

- 担当は Coordinator。結果は `completed`。確認日時は 2026-12-10 06:49 UTC。
- 対象は仕様リポジトリの旧Staging・本番配布と、Control Planeの運用手順。

## 変更

- 仕様リポジトリの [PR #277](https://github.com/awop-work/ai-worker-operations-platform/pull/277) を `main` にマージした。旧配布ワークフロー2件、配布CI、ビルドAction、`deployment/` の配布資材、配布専用のRustコードとテストを削除し、運用文書の参照先を更新した。
- GitHubで旧ワークフロー3件の状態が `deleted` になったことを確認した。旧配布用Secretの登録8件と本番有効化変数1件を削除した。配布ランナーの許可先は `awop-ops` の1リポジトリ、許可ワークフローは同リポジトリのStaging・本番の2件。移設先のSecret登録はリポジトリに2件、各環境に3件ずつある。
- Control Planeの `docs/dev/staging-services.md` から、移設先のsystemdユニットを参照するようにした。[developのPR #195](https://github.com/awop-work/awop-control-plane/pull/195)・[mainのPR #196](https://github.com/awop-work/awop-control-plane/pull/196)

## 検証

- 両PRでControl PlaneのCIが成功した。Stagingの対象判定で `develop` のマージコミット `36b6476` と照合し、事前確認、配布、配布完了メッセージを確認した。[Staging配布](https://github.com/awop-work/awop-ops/actions/runs/48488575935)
- 本番の対象判定で `main` のマージコミット `64885fe` と照合した。検証と対象判定は成功し、有効化変数が未設定のためビルド・配布はスキップされた。[本番通知の実行](https://github.com/awop-work/awop-ops/actions/runs/48488627486)
- 仕様リポジトリでは `npm run local:build`、`npm run local:test`（2件）、`git diff --check` が成功した。旧配布用CLIコマンドの廃止と現行の文書リンクを確認した。文書検査の `check-traceability`、`check-decision-mapping`、`check-open-decisions` は変更前後の両方で失敗し、終了コードと診断が一致した。
- 各PRの作業ツリーとControl Planeの通常の作業ツリーは、PR作成後・マージ後ともに差分なし。仕様リポジトリの通常の `main` はマージ済みの `131913b3` に揃え、開始時の未追跡Summary 10件を保全した。この記録を加えて未追跡Summaryは11件。
