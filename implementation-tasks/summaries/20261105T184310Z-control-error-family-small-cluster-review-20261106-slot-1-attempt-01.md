# control-error-family-small-cluster-review-20261106 実行Summary

- Task: control-error-family-small-cluster-review-20261106
- Worker: slot-1
- Attempt: 142db6f0-7c23-496d-b8f0-beb19e5997d1
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-05T18:43:10.341Z

## 実行結果

候補は CLI Task 読み取りの非公開 ReadGateError です。生成箇所は同一ファイル内の5か所で、各箇所に組み込み Error を直接生成させる小さな変更を提案します。既存の例外分類とトランザクション内での throw は維持する必要があります。

## 変更Path

- なし

## 検証

- 読み取り専用の rg、ファイル確認: 指定された src、tests、workflow 要件を調査。テスト、DB、ネットワーク接続、ファイル変更は実行していません。

## Findings

- 報告（未検証）: 観察: src/control-server/task-assignment/cli-task-read-production.ts:86-94 の ReadGateReasonCode と ReadGateError、同:431-447 の readGateError と isReadGateError はすべて非公開で、検索した src と tests に exported alias や他ファイルからの直接利用はありません。生成は同:403、410、417、473、486 の5か所です。consumer は同:803-806 の catch 一か所です。
- 報告（未検証）: 観察: コードは SESSION_STALE、IDENTITY_UNAVAILABLE、RUNNER_BINDING_UNAVAILABLE、PROJECT_ACCESS_DENIED を分類し、同:255-260 の REJECTED projection に変換します。その他の例外は TASK_READ_UNAVAILABLE に変換され、元の例外メッセージや payload は返りません。src/control-server/task-assignment/cli-task-read.ts:152-170 は projection の拒否理由を結果に移し、query の想定外例外も TASK_READ_UNAVAILABLE にします。
- 報告（未検証）: 観察: src/app/api/runner/v1/tasks/read/route-implementation.ts:53-99 では、入力不正は400、Runner 認証失敗は401、処理結果の REJECTED を含む正常な結果は200、未処理の unavailable は503です。Runner credential と request の Runner、session、generation の照合に加え、production query は session、Runner owner、binding、membership と TASK_RECEIVE 権限を再検査します。これらは実際の認証・認可境界であり維持が必要です。
- 報告（未検証）: 観察: この Error の識別は発行元認証ではありません。同:440-446 は instanceof Error と reasonCode の値だけを検査するため、同じ属性を持つ別の Error も分類されます。これを WeakSet や instanceof subclass に変えると、DB 等から同じ形の Error が投げられた場合の既存動作が変わります。
- 報告（未検証）: 観察: 同:794-807 の RepeatableRead interactive transaction の外側で例外を捕捉しているため、ゲート拒否の throw は transaction を失敗させてから projection に変換します。ゲート自体は読み取りですが、既存の rollback 経路を保持するため、transaction 内で単に REJECTED を return する変更は提案しません。
- 報告（未検証）: 提案: cli-task-read-production.ts の5か所で、readGateError(reason) を Object.assign(new Error("Runner task read gate rejected."), { name: "ReadGateError", reasonCode: reason }) に置き換え、同:431-438 の factory のみ削除します。型と isReadGateError は外来 Error の既存分類を維持するため残します。生成された Error の name、message、reasonCode およびプロパティ付与順を維持します。stack の生成位置は変わるため、stack の完全一致を保証する提案ではありません。
- 報告（未検証）: 検証候補: tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts:63-103 と route のテスト、および tests/integration/awop-09-22-c2-d1/task-read.test.ts:482-583。後者は binding、membership 失効、session 失効と receipt mutation がないことを確認します。実 DB テストは同:16-37 の専用 awop_test と明示的 opt-in が必要で、今回未実行です。外来 Error の構造的分類と rollback の直接検証は既存テストでの網羅を確認できていません。
- 報告（未検証）: 未確認: protocol の parser 実装は許可された read scope 外であり、直接確認していません。src/control-server/task-assignment/cli-task-read.ts:99-112 は拒否結果を protocol parser に渡すことまで確認しました。

## Follow-up

- なし
