# control-setup-results-followup-review-20261102 実行Summary

- Task: control-setup-results-followup-review-20261102
- Worker: slot-1
- Attempt: 7b11fa5e-afd6-441a-b306-dd84a42f4fee
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-02T14:53:14.646Z

## 実行結果

8候補ファイルを現行ソース、指定要件、前回レビューと照合した。前回指摘した2件の旧契約の呼び出し元は更新され、ソース上で新たな認可・retry・HTTP応答の回帰は確認しなかった。Prisma 6.17.1の実装はcallbackのErrorを同一参照で再送出するが、rollback成功を保証するものではない。候補に対する実DB検証は未実施。

## 変更Path

- なし

## 検証

- 候補8ファイルと現行ファイルの差分、呼び出し元、指定要件、前回レポート、インストール済みPrisma runtimeの読取: 完了。指示に従いテストの再実行、DB接続、外部サービスへの接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 観察: 前回指摘した直接利用箇所は、[demo-initial-analysis-flow.ts](../../[local path omitted]
- 報告（未検証）: 観察: [route-implementation.ts](../../[local path omitted] wire形式に変更は見当たらない。旧エラーメッセージだけを持つ例外は意図的に503となる。
- 報告（未検証）: 観察: [runner-repository-setup.ts](../../[local path omitted]
- 報告（未検証）: 観察: インストール済み[@prisma/client package.json](../../[local path omitted] transaction callback実装は、catchした値についてrollbackをawaitし、その後に同じ値をthrowする。したがって候補が使うErrorの参照同一性は、このインストール済み実装のソースで裏付けられる。ただしrollbackの失敗はcatchして抑制するため、同じErrorが返った事実だけではDB上のrollback成功を証明できない。
- 報告（未検証）: 観察: [runner-availability-module-boundary.test.ts](../../[local path omitted]
- 報告（未検証）: 未解決: 候補のmockはrollback順序を表現するが、実Prisma・DBでのrollback、競合、失効race、403・404・409をこのレビューでは検証していない。Ticketに記載された過去のDB受入結果は今回の候補に対する実行結果ではない。

## Follow-up

- 候補を適用した最終sourceに対し、専用テストDBで対象integration testを実行し、rollback、403・404・409、認証・権限失効と競合を確認する。
- 独立モジュール間の実装同士の接続を実証する必要がある場合は、別々にロードした実setupとrouteを使うテストを追加する。
