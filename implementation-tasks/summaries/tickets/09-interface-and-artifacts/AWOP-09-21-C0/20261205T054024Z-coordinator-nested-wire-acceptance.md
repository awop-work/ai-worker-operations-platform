# AWOP-09-21-C0 既知の入れ子フィールドの直列化を確認

- Worker: coordinator
- Attempt: 手動検証
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-12-05T05:40:24Z

## 実行結果

依頼受付のコンテキスト、契約草案の判断、リポジトリ影響分析について、現行Rustの直列化が旧TypeScriptの既知フィールド順と一致した。対象は `conversation_delivery.rs` の作業ツリー `068abee5` と、旧TypeScript `11c5bc6` と同じ会話契約ソース。

## 検証

- WorkerのRust対象3試験が成功。既存代表7ケース、入れ子3ケース、空でないEvidence、不正な版番号の拒否、既存の版番号の再送を含む。[Workerの報告](20261205T053338Z-slot-1-attempt-03.md)
- Coordinatorは現行Rustライブラリをオフラインで新規コンパイルし、旧TypeScriptの出力と比較した。上記の代表7件と入れ子3件、安全停止時の検証失敗1件の11件で、JSON値と出力バイト列が一致した。対象の差分検査も成功した。

## Follow-up

- 新規結果の任意状態の順序、不対UTF-16を含むPlanned Impactの公開入力、今回の比較に含めていないvariant、配布消費側の依存版は引き続き検証対象。今回受け入れたのは既知の入れ子3ケースを含むローカルの実行結果。
