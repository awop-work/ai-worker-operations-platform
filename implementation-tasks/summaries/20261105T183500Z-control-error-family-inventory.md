# Control PlaneのError生成の横断確認

- Worker: Coordinator、独立レビュー進行中
- Outcome: partial（調査中）
- Execution Repository: Control Plane
- Updated At: 2026-11-05T18:35:00Z

## 確認結果

Control Planeの共有Error生成処理は、生成したErrorの識別にWeakSetを使っている。現行の`src/control-server`では、この処理への参照が91ファイルに残り、直接呼び出しは96か所ある。ファイルの内訳は永続化34、Workflow 26、Task割当18、Request 5、競合3、Runner Transport 2、Gate・分析・認可が各1ファイル。参照数は修正すべき箇所数を意味しないが、Draftの修正だけでは利用者が求めた同種の整理を完了できない。

各利用箇所ではエラー分類、外部応答、機密情報の除外、トランザクションの取消しが異なり得る。独立レビューで呼出元を確認し、まとまりごとに既存動作と検証対象を特定してから変更する。通常の組み込みErrorと、Worktreeの権限確認に使うWeakSetは別に扱う。

共有処理を使わずにエラーをWeakSet／WeakMapで識別する実装も、Runner認証、Pairing、監査、Command Outbox、Map入力などに残る。principal tokenや検証済み結果の識別など、認可・信頼境界を守るための別用途も同じ検索結果に含まれるため、名前だけで一括削除しない。

## Follow-up

- 独立レビューはDraftの分類・transactionを確認し、全生成箇所の呼出元とtransactionの対応付けは未完として報告した。報告は未完として収集し、Draftの本番経路と書込み後rollbackに対象を絞った追加レビューを開始した。
- Draft保存後の書込み失敗について、対象を直接検証する実DBテストの有無を引き続き確認する。
