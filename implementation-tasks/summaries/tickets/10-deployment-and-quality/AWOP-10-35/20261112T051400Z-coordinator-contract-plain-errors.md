# Task Contractの通常エラー

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 実装・局所検証済み
- Execution Repository: protocol、control-plane

## 変更

Task Contractと会話入力の検証結果を通常のErrorのcauseへ埋め込む処理を除いた。検証失敗の詳細は既存の結果型で取得でき、throwするAPIのメッセージ、入力の検証順序とWire形式を維持している。Control Planeの契約保存前の検証も同様に整理した。外部ConsumerがError.causeに依存していた場合は互換性が変わる。

## 検証

Protocolの全262件と型検査、Control Planeの関連33件と製品・テスト型検査、Runnerの関連133件と製品・テスト型検査が成功した。Control Planeの対象Lint、不正な契約をトランザクション開始前に拒否する確認、4リポジトリのConsumer静的レビュー、適用後の差分確認が成功した。ビルド済みProtocolとローカル3利用先の生成物は一致する。Consumerの依存指定は古い固定revisionのままであり、クリーンインストールとCIの整合は未解決。実DB検証は最終段階に残る。
