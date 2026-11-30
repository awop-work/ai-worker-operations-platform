# decision-review-cp-assignment-principal-guards-remaining 実行Summary

- Task: decision-review-cp-assignment-principal-guards-remaining
- Worker: slot-1
- Attempt: 8dce2434-7ce5-4f43-ab8c-e09845f282b0
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-27T15:51:14.718Z

## 実行結果

指定された旧版・現行版と新規テストを読み取り専用で比較した。変更に起因する対処可能な不具合は見つからなかった。

## 変更Path

- なし

## 検証

- 指定された旧版2ファイル、現行版2ファイル、新規テストのSHA-256確認と差分比較: すべて指定されたハッシュ接頭辞と一致。差分はSessionとprincipalの条件分割に限られる。
- テスト・ビルド・DB・ブラウザー検証: 契約に従い未実行。Worker報告のstrict compileとローカルテスト58件は独立した検証ではない。

## Findings

- 報告（未検証）: 観察: src/control-server/persistence/task-assignee-repository.ts:63 では、SessionとGenerationの存在、Session状態とactor、Generationの一致、有効期限を別々の意味ある判定に分けている。旧版の全operand、左から右への評価、null時の短絡、BigInt変換の位置、TASK_ASSIGNMENT_FORBIDDENは維持される。変換自体が例外を投げる場合の外側のエラー処理も変更されていない。
- 報告（未検証）: 観察: src/control-server/task-assignment/cli-task-receipt-production.ts:586 では、principalの形、3つの識別子、Generationの型・安全な整数・非負を分けている。旧版と同じ順序でプロパティを読み、失敗時は後続getterを評価せず、同じCLAIM_RESERVATION_PERSISTENCE_ERRORを返す。receiveとresumeはいずれもrequest参照とtransaction開始より先に判定する。
- 報告（未検証）: 観察: assignmentのSession拒否はMembership、Taskの読み取りおよびmutationより先に発生する。change入口には従来どおり判定前の行ロックがある。差分はtransaction、Claim、Lease、Reservationの処理を変更していない。requirements/06-task-assignment.mdのSession・Generation再確認と受領資源の要件に照らして、今回の条件分割による不整合は確認されなかった。
- 報告（未検証）: テストの限界: tests/unit/awop-06-assignment-principal-guard.test.ts:8 は8種類のSession拒否についてread入口でMembershipとTaskに到達しないことを確認する。change入口のロックやmutation、getterの評価順、BigInt変換例外、成功経路は実行していない。同ファイル:40 はreceiveとresumeの8種類の不正principalについてrequest getterとtransactionへの未到達を確認するが、識別子の全境界、安全整数の上限、複数不正値や副作用を持つgetterの組合せは網羅していない。これらの順序維持は今回の差分の静的比較に基づく。
- 報告（未検証）: 未確認: 最終的な実DBでのassignment・receipt・競合検証とブラウザー確認は別途必要。

## Follow-up

- なし
