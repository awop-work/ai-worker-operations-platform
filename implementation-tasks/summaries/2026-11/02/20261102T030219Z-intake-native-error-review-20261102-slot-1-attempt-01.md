# intake-native-error-review-20261102 実行Summary

- Task: intake-native-error-review-20261102
- Worker: slot-1
- Attempt: 38a73131-20b1-41b9-8777-9898edab6483
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-02T03:02:19.950Z

## 実行結果

3件の未適用パッチを現行ソースと照合した。変更によって新たに生じる具体的な不具合は確認されなかった。ただし、許可された読取範囲外のConsumer、悪意あるErrorの一部境界、およびDB統合動作は未検証。

## 変更Path

- なし

## 検証

- git apply --check <各パッチ>: Protocol、Runner、Control Planeの3件すべて成功。ファイル変更なし。
- テスト実行: 今回のレビューでは未実行。提示されたProtocol 213件、Runner 114件、Control 32件などの成功結果は独立に再検証していない。DB integrationは提示情報でも未実行。

## Findings

- 報告（未検証）: 観察: Protocolの runner-api/request-intake-contract.ts にある6箇所は、project、repository、evidence、resolved question／answer、repository assessment、impact analysisの参照失敗を、同じ固定messageとcauseを持つnative Errorへ置換する。検証順序と成功時のdecision生成は差分上変わらない。
- 報告（未検証）: 観察: Runnerの src/runtime/request-intake-conversation.ts は検証エラーをローカルのcauseとして保持し、src/runtime/cli-adapters/local-cli-adapter.ts は最大8階層をたどる。変更後はmessageとcauseのown data propertyが両方完全一致した場合にINVALID_REFERENCEへ変換し、それ以外はINVALID_FORMATとなる。出力はSAFE_STOPPEDの許可済みmetadataに限定される。
- 報告（未検証）: 観察: 変更されたRunnerテストは入れ子の一致・不一致、cause getter、循環を扱う。既存テストは両CLIで参照失敗時のSAFE_STOPPEDと秘密値の非送出、および正常なdraftを検査する。ただし6経路すべてについてRunner経由の分類を個別に保証してはいない。
- 報告（未検証）: 観察: 公開型 RunnerRequestIntakeValidationError と旧name／codeは削除される。これは明示的に許可されたAPI変更であり、runner-api/index.ts の再exportにも反映される。指定範囲内ではRunnerの旧判定とProtocol・Controlの該当テストが移行対象だった。
- 報告（未検証）: 未解決: Runnerの既存処理はdescriptor取得前に instanceof Error を評価し、真正のTaskContractValidationErrorについてはcodeとfieldを直接読む。例外を投げるProxyや、発行済みエラーに後付けされたaccessorに対する安全停止は今回の変更と既存テストだけでは保証できない。これは差分で新たに導入された不具合とは確認できない。
- 報告（未検証）: 未解決: 公開Error APIのConsumer全体と、固定されたProtocol依存の更新・混在期間の互換性は、指定された読取範囲だけでは確定できない。旧Runnerと新Protocolが組み合わされると旧name／code判定は一致せず、参照エラーはINVALID_FORMATに分類される。

## Follow-up

- 統合時にProtocolとRunnerの固定依存を整合させ、公開API変更のConsumer移行と対応バージョンを確認する。
- 悪意あるProxy、message／cause accessor、変更された真正TaskContractValidationError、および6参照経路の分類について必要な境界テストを検討する。
- 専用テストDBを使える環境で、変更されたControl PlaneのDB integrationを実行する。
