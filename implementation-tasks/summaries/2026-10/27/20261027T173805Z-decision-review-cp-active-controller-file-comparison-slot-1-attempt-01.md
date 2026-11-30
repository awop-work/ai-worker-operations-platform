# decision-review-cp-active-controller-file-comparison 実行Summary

- Task: decision-review-cp-active-controller-file-comparison
- Worker: slot-1
- Attempt: 3e80a4fb-fbe7-4cec-b371-d10c7d78a8a3
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-27T17:38:05.540Z

## 実行結果

指定された2ファイルの内容比較と現行Consumerの静的調査を完了しました。削除対象を使う現行呼び出し元は確認されず、残存する単一Controller処理の実装に差分はありません。実行時の受け入れ確認とDBテストは別途必要です。

## 変更Path

- なし

## 検証

- shasum -a 256 および diff -u（指定された2ファイル）: 旧ファイルは 52f9dfe165890f2d3e5e0b65050f274ba24b568522ba9e5324423f5d6d780064、現行ファイルは 1b521ee5d328cf6e47dcaf01165f6edc18853f3122334378ae720c04dfbcb625 で、どちらも指定値と一致。diffの終了コード1は差分の存在を示す。
- 登録4リポジトリと指定仕様範囲で対象シンボルを静的検索: 削除された3シンボルの現行Consumerは確認されなかった。生成物、依存ディレクトリ、Git内部およびlockfileは検索対象外。
- 指定Unit Test・DB Integration Testの静的閲覧: テスト、ビルド、型検査、DB接続は契約に従い実行していない。

## Findings

- 報告（未検証）: 【観察】差分は旧ファイル末尾の ActiveController オブジェクト型、createActiveController ファクトリー、runWithActiveController エイリアスの削除だけ。ファクトリーの run は withActiveController に委譲し、runExclusive は run に委譲していた。削除された名前を直接importする未知のConsumerには互換性影響があるが、調査した現行Consumerには影響を確認できない。
- 報告（未検証）: 【観察】残存する [active-controller.ts](../../[local path omitted] の入力検証、エラー分類、Serializable transaction、PostgreSQL transaction-scoped advisory lock、lock取得後のoperation実行はテキスト上変更されていない。lock・入力・エラー・transactionの挙動変更は差分からは認められない。
- 報告（未検証）: 【観察】現行の本番呼び出し元 [controller-restart-reconciliation.ts](../../[local path omitted] は残存する withActiveController を直接使用する。Protocol、Runner、Webの検索でも削除シンボルは見つからなかった。[package.json](../../[local path omitted] はprivate packageでexports宣言を持たず、確認した仕様と正式Ticketも単一Active Controllerの振る舞いを要求するが、削除した名前を公開契約として指定していない。
- 報告（未検証）: 【観察】[Unit Test](../../[local path omitted] は模擬transactionで不正なlock応答と取得失敗のエラーを確認する設計。[DB Integration Test](../../[local path omitted] は2クライアントの同時取得拒否を検証する設計で、指定のopt-inと専用DB URLがなければskipする。これらは静的に確認しただけで、成功やDB上の排他・解放を実証したものではない。
- 報告（未検証）: 【提案】既存の公開契約と単一Controllerの振る舞いを維持し、対象受け入れ確認および必須DB Integration Testを別工程で実施する。今回の差分を根拠に新たな互換wrapperを要求する理由は確認できない。

## Follow-up

- 別工程で対象受け入れ確認と専用Test DBを用いたIntegration Testを実施し、skipを成功として扱わず結果を確認する。
