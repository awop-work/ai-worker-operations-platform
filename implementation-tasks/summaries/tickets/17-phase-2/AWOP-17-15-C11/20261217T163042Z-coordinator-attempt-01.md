# 一括再解析で2件の確定が続く場合の検証

- Worker: `coordinator`
- Attempt: 手動記録／AWOP-17-15-C11 01
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-17T16:30:42Z

## 実行結果

[一方の確定後にもう一方が競合した条件](../AWOP-17-15-C3/20261217T155254Z-coordinator-attempt-01.md)で、API→Web、Web→APIの両順序で下書きを確定できた。対象自体が途中で変わった場合は確定を拒否した。

## 変更Path

- control-plane の `crates/awop-control-plane/src/baseline_draft_edit.rs`（c71e9225）
- 同じクレートの `tests/baseline_analysis_batch_http.rs`（1cec5deb）

## 検証

- 使い捨てのPostgreSQLに4つの新規DBを作り、それぞれ93件の移行を適用した。`cargo test --offline --locked -p awop-control-plane --test baseline_analysis_batch_http` の専用DB試験を1件ずつ実行し、全4件合格。検証後は試験用コンテナを停止した。
- 最初の確定で第2版、次の確定で第3版になった。提出だけでは現行版は変わらない。確定するたびに他方の内容が引き継がれ、予約時の根拠と履歴が残ることを確認した。
- 旧版、権限失効、対象自身の更新、更新してから元の内容に戻した場合、復元世代の変更を拒否し、確定前後のDB状態が一致。片側失敗時も元の予約を再照会し、成功した側を確定できた。

## Findings

確定時に予約対象と発行時の根拠を照合し、既存の履歴判定を経て現在の全体版を使う。作成時の根拠を変更しない。通常の単独解析の確定条件は維持した。

## Follow-up

利用者の実リポジトリには接続していない。表示中の履歴の選択位置や画面からの操作を含む親チケットの受け入れは、残る項目と合わせて判定する。
