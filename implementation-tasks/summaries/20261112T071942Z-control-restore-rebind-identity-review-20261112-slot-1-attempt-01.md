# control-restore-rebind-identity-review-20261112 実行Summary

- Task: control-restore-rebind-identity-review-20261112
- Worker: slot-1
- Attempt: 2cde05fd-1f58-469b-ac08-6b3abb3f7289
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-12T07:19:42.702Z

## 実行結果

Post-CASの4行に共通する識別子比較は小さな関数にまとめられる。各行の評価位置と短絡順序を維持する必要がある。指定された範囲では正式要件・受入条件の本文を確認できないため、仕様との照合は未完了。

## 変更Path

- なし

## 検証

- 指定されたソースとテストの読み取り: 実施。テストとDB操作は実行していない。

## Findings

- 報告（未検証）: 観察: claim-reservation-waiting-resume.ts:681-720では、再読込した旧・新Executionと旧・新Leaseのそれぞれについて、行固有IDの直後にprojectId、taskId、claimId、runnerIdを同じ順序でsnapshotと比較している。これら4項目が共通化の対象。全4行のnull確認は既に各比較より前にある。
- 報告（未検証）: 提案: 行とsnapshotを受け取り、projectId → taskId → claimId → runnerIdの順に短絡評価する局所関数を設け、各行の固有ID確認の直後に呼ぶ。呼び出し時に各プロパティを引数として展開・分割代入したり、4行分を先に配列化して評価したりしない。異常時は既存と同じwaitingResumeRejected()を呼ぶ。
- 報告（未検証）: 観察: execution-validity.ts:879-929の所有関係とRunner bindingも関連するが、前者はTask・Claim・4行間の横断比較、後者は旧新Sessionと世代の関係を確認する。execution-validity.ts:1039-1111では検証順と返す理由も定義されているため、post-CASのsnapshot比較と統合する提案はしない。
- 報告（未検証）: 観察: 行固有ID、旧・新Runner Session、旧Claim世代と新snapshot世代、Execution状態・attemptNumber、Leaseの状態・releasedAt・expiresAtはそれぞれ別の不変条件である。特に旧Leaseの期限の元値との一致と、新Leaseの有効期限・作成時期限との一致は異なる時間条件であり、共通IDチェックへ移さない。
- 報告（未検証）: 観察: transactionの再読込行、初回読込のclaim・oldExecution・oldLeaseなどはモックやProxy経由でgetterを持ち得る。既存の比較は左辺、右辺の順にプロパティを読み、失敗時には後続を読まない。snapshotはexecution-validity.ts:1155-1174で凍結された通常のデータとして作られるが、再読込行を同様と仮定しない。parseExecutionとparseLeaseも入力のプロパティを複数回読み、元の入力やcontractVersionIdは後で再読込されるため、パース前へのチェック移動やキャッシュは観測可能な挙動を変え得る。
- 報告（未検証）: 観察: 新Lease・Executionの作成とTask状態更新はClaim CASおよび再読込検証より先に行われる（claim-reservation-waiting-resume.ts:574-720）。不一致時は例外を維持し、通常のtransaction rollbackまたはcaller-owned transactionのSAVEPOINTへのrollbackを通す必要がある（同:790-810）。getterが例外を投げた場合の既存エラー変換も変えない。
- 報告（未検証）: 既存テスト: tests/unit/awop-06-08-resume-priority-execution.test.ts:402-435はpre-rebindの識別子・世代・状態の不一致を検証する。tests/integration/awop-06-08-resume-priority-execution.test.ts:897-945、947-983、1039-1096は再読込失敗、事前の不整合、CASおよびClaim再読込不一致時のrollbackを検証し、同:1098以降は正常なrebindを確認する。
- 報告（未検証）: 追加すると有用な検証: 4種のpost-CAS再読込行それぞれでProject・Task・Claim・Runnerの不一致を注入し、拒否と全resume書込みのrollbackを確認する。各比較で先行項目を不一致にし、後続getterが呼ばれないこと、IDチェックが共通チェックより先であること、getter例外のエラー変換とcaller-owned transactionのSAVEPOINT rollbackを確認する。既存のpost-CAS不一致テストはClaimのversionを対象としており、4行の各識別子の網羅を示していない。

## Follow-up

- 正式要件・ADR・対象Ticketの該当箇所を提示するか、対象を特定した読み取り範囲を追加して、提案と受入条件の照合を完了する。
