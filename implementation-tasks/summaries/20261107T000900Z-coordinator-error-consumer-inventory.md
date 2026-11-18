# エラー分類の利用状況

- Worker: Coordinator
- Outcome: partial（調査のみ）
- Execution Repository: control-plane
- Updated At: 2026-11-07T00:09:00Z

Control Planeの製品ソースで、組み込みErrorに情報を付け加える実装は字句検索上99箇所、97ファイルに残っている。これは不要な実装の件数ではない。

構文解析では、`defineErrorFamily`を使う95組のうち92組で判定関数の直接呼び出しがあった。残る3組も、エラーのcodeやretryableが診断・再試行の判定に使われるため、判定関数の呼び出しがないことだけでは安全に削除できない。動的参照や別構文で生成されるErrorの全分類までは完了していない。

## Follow-up

- 各境界の失敗分類とtransactionのrollbackを維持できる範囲を確認し、不要な生成・中継を整理する。
