# control-setup-results-review-20261102 実行Summary

- Task: control-setup-results-review-20261102
- Worker: slot-1
- Attempt: ebf8f45c-bc79-4514-b0a2-d532697230cb
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-02T14:49:46.944Z

## 実行結果

4つの候補ファイルを現行ソースおよび指定要件と照合した。認証・認可・fence・retryの順序と成功時のHTTP応答は維持されている一方、既存テストの更新漏れが2件ある。Prismaの実transactionでrollback後に期待する応答が返ることは未検証。

## 変更Path

- なし

## 検証

- 候補4ファイルと現行ファイルのdiff、指定要件および関連する呼び出し元・テストの読取: 完了。依頼に従いテスト、DB、外部サービスは実行・接続していない。Coordinatorによる対象compile・lint・mock transactionのunit test 14件成功は提示情報であり、独立検証していない。

## Findings

- 報告（未検証）: [P1] 既存の統合テスト呼び出し元が新しい戻り値型に未対応。[demo-initial-analysis-flow.ts](../../[local path omitted] はexecute結果のauthorized.bindingを直接参照するが、候補では[runner-repository-setup.ts](../../[local path omitted]
- 報告（未検証）: [P1] 独立モジュール境界の既存テストが旧契約のまま。[runner-availability-module-boundary.test.ts](../../[local path omitted] はメッセージのみが一致するErrorを投げて403/404/409を期待するが、候補の[route-implementation.ts](../../[local path omitted]
- 報告（未検証）: [未検証の前提] [runner-repository-setup.ts](../../[local path omitted] callbackが投げたErrorとtransactionのreject値の参照同一性に依存する。Prismaがその同一性を保つ根拠は今回の読取範囲に提示されておらず、変更されたmockは同じErrorを再throwするため、この前提を証明しない。同一性が失われれば権限拒否・対象不存在は503になる。実Prisma・専用DBで各応答とrollbackを検証し、保証できない場合は同一性に依存しない方式を検討する必要がある。
- 報告（未検証）: [確認済み] 候補はDevice認証を各transactionの先頭で行い、AUTHORIZEではmembership fence、権限検査、repository fence、対象検査、binding更新の順を維持する。Serializable transactionとTASK_READ_CONTEXTのみ最大3回の試行も維持される。成功値はrouteで展開され、400・401・503の既存経路も維持される。403/404のmockテストはreject後のrollback順序を確認するが、実DBのrollbackや全409経路は確認していない。
- 報告（未検証）: [確認済み] 候補のrouteは構造化結果を値で判定するため、setupの独立モジュールインスタンスに依存しない。一方、候補内の独立モジュールをうたうテストは実際には別インスタンスをロードしていない。任意の旧エラーメッセージは503に変換される。

## Follow-up

- 既存呼び出し元と独立モジュール境界テストを新しい結果型に合わせ、影響対象の型検査とテストを実施する。
- 専用テストDBでPrismaのinteractive transactionを使い、403・404・409の応答、rollbackおよび認証・権限失効との競合を確認する。
