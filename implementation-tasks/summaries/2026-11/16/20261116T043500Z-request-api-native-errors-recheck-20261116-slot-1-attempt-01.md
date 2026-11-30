# request-api-native-errors-recheck-20261116 実行Summary

- Task: request-api-native-errors-recheck-20261116
- Worker: slot-1
- Attempt: a239a045-de0c-4193-8424-90779cd53469
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-16T04:35:00.653Z

## 実行結果

未適用の改訂パッチを直前の実装と前回レビューに照らして静的に再確認した。前回のP2002の具体例とDB projectionテストの指摘は修正されているが、発行元を模造した未知エラーによる応答変更は残る。

## 変更Path

- なし

## 検証

- 指定パッチ、前回レポート、対象Ticket、指定範囲の実装とテストの静的照合: 完了。指示に従いテスト実行、DBアクセス、外部サービス接続は行っていない。

## Findings

- 報告（未検証）: [P2] 発行元の厳密な識別は引き続き失われる。パッチの src/control-server/request/request-api-errors.ts は公開された REQUEST_API_FAILURE_ORIGIN と予約済み message の組合せを受け入れる。例えば依存先が code を持たない Error('REQUEST_API_NOT_FOUND', { cause: REQUEST_API_FAILURE_ORIGIN }) を投げると、mapReadError は同一オブジェクトを再送出するものの、src/app/api/projects/[projectId]/requests/route-serialization.ts はそれをRequest APIのnot-foundとして扱う。直前の実装では同じ未知エラーはcodeを持たないためunavailable応答だった。CONFLICTを模造した場合は作成時の再読込にも入る。前回のP2002付きの具体例は、改訂版で下位エラーの変換を優先するためCONFLICTに変換され、追加テストもそのケースを対象としている。
- 報告（未検証）: 直前の実装は src/shared/error-family.ts のWeakSetで発行済みオブジェクトを識別していた。改訂版は通常の本物のRequest APIエラーを同一オブジェクトのまま再送出する一方、エラーに後からcode='P2002'が付いた場合はmapMutationErrorで新しいCONFLICTに変換するため、旧実装の発行identity優先とは異なる。
- 報告（未検証）: 前回指摘された tests/integration/awop-03-07-approved-public-projection.test.ts の直接code判定は、パッチでrequestApiFailureによる判定に修正されている。実DBテストは実行していない。
- 報告（未検証）: 通常のRepository、Approval、ReapprovalおよびVersion Storeエラーの変換先は直前の実装と一致する。未知の通常エラーは同一オブジェクトで再送出される。入力fieldはcauseからrequestApiFailureへ伝播し、既存のuserIdとaffectedTaskIdsのテストも新しい読み取りに更新されている。
- 報告（未検証）: 通常のCONFLICTは作成ルートの所有者付き再読込へ到達する。パッチはインメモリのreplayテストと、重複作成時のRequest・Audit件数を確認するDBテストを追加している。実DBでの競合、rollback、公開応答は未実行。
- 報告（未検証）: code、field、name、messageの直接観測形状は変更されるが、指定範囲内の通常の本番消費箇所は新しい読み取りに更新されている。これは内部表現の変更であり、それ自体を公開HTTP応答の変更とは判断していない。

## Follow-up

- 発行済みidentityを維持する方法を検討し、公開originを使ったcodeなしの未知エラーがHTTP応答やcreate-conflict replayに与える影響を回帰検証する。
- 専用テストDBで変更対象の必須統合テスト、競合およびAudit rollbackを検証する。
