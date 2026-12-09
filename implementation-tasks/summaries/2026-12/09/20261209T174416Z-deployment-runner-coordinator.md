# AWOP配布用ランナーの復旧

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `spec`
- Updated At: 2026-12-09T17:58:10Z

## 実行結果

中央リポジトリは公開で、組織のランナーが所属していた `Default` は公開リポジトリからの利用を許可していなかった。中央リポジトリ専用の `AWOP Central Deploy` グループを作成し、利用できるワークフローを `main` の `deploy-staging.yml` と `deploy-production.yml` に限定した。

承認を受けた古いStaging配布4件（`48322231388`、`48249520226`、`48246598097`、`48219284133`）がすべて `cancelled` になったことを確認した。配布実績のあるランナー7を専用グループに移した。待機が続いたため、ジョブが未割り当てでローカルのWorkerも存在しないことを確認し、対象サービスを再起動した。その後、GitHubへの再接続とジョブの割り当てを確認した。

## 検証

GitHub Actionsのジョブ情報で、次の4件の `validate` がランナー7、グループ3に割り当てられたことを確認した。

| コンポーネント | Staging | 本番 |
| --- | --- | --- |
| Web | [配布成功](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/48357833317) | [配布失敗](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/48357954378) |
| Control Plane | [監視終了時点でビルド中](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/48358032237) | [配布ジョブ開始前に取消済み](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/48361110499) |

Web本番はビルドと配布前検査を通過した。配布中のヘルスチェックでHTTP 503が続き、ジョブは失敗した。GitHub Actionsの出力からは切り戻し結果と現在の稼働版を特定できなかった。

## 変更Path

ワークフローとアプリケーションの変更なし。組織のランナーグループ設定と配布サービスを操作した。

## Follow-up

依頼範囲がマージまでに変更されたため、待機中だったControl Plane本番の配布を取り消し、監視を終了した。Control Plane Stagingの最終結果とWeb本番の稼働状態は未確認。
