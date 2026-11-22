# test-case-audit2-cp-immediate-deletion-14 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-14
- Worker: slot-3
- Attempt: 39cd5f23-3b7e-4b57-a464-138938f09c39
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:37:20.480Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を確認し、指定20宣言を調査した。削除可9件、残す5件、未判定6件。Group専用関数に製品側の呼出元は見つからなかった一方、そのテストの一部は現行Web受領も使う共通処理を通るため、Groupテストという理由だけで削除可にはしていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミットと一致。読み取り専用の静的調査を実施し、テストやDB操作は実行していない。
- CASE|tests/unit/awop-06-02-claim-reservation-transaction.test.ts|154|未判定|不正なclock、rechecker、lease期間をトランザクション前に拒否する観測を含む。getterの読順自体は内部事情だが、現行構成から不正値に到達する可能性と固定代替を十分確認できていない|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:396; src/control-server/task-assignment/web-self-task-receipt.ts:151; .github/workflows/ci.yml:33: 未判定
- CASE|tests/unit/awop-06-02-claim-reservation-transaction.test.ts|180|残す|発行済みErrorの識別と偽装オブジェクトの拒否を検査する。識別を誤ると実際の受領エラー分類が変わる。prototypeやプロパティ属性の全てが必要という判定ではない|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-contract.ts:41; src/control-server/task-assignment/web-self-task-receipt.ts:56; .github/workflows/ci.yml:33: 残す
- CASE|tests/unit/awop-06-02-claim-reservation-transaction.test.ts|230|未判定|各Claimエラーの固定メッセージと未知コードのfallbackを直接検査する。Web受領はcodeを使い、Group専用処理はmessageを使うが、他の現行呼出元での表示・秘匿への影響を確認し切れていない|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-contract.ts:48; src/control-server/task-assignment/web-self-task-receipt.ts:56; src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:641; .github/workflows/ci.yml:33: 未判定
- CASE|tests/unit/awop-06-03-claim-reservation-faults.test.ts|597|残す|保存済みExecutionのRunnerが再送と異なる場合のreplay conflictを検査する。459はpayload変更であり、Runner比較を削除しても検出できない。getter回数の観測自体は内部順序に依存する|src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts:250; tests/unit/awop-06-03-claim-reservation-faults.test.ts:459; .github/workflows/ci.yml:33: 残す
- CASE|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts|581|削除可|Group側で不完全policyを事前拒否し、Group transactionを開かない観測。製品側からGroup関数への呼出元はなく、この観測は現行入口のpolicy検証を実行していない|src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:699; src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:373; .github/workflows/ci.yml:33: 削除可
- CASE|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts|626|削除可|別担当の二子を一括入力するGroup結果と架空harness上の保存を検査する。現行Webは認証利用者の単独Taskを受領し、このGroup入口は呼ばない|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:637; src/control-server/task-assignment/web-self-task-receipt.ts:151; .github/workflows/ci.yml:33: 削除可
- CASE|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts|671|削除可|Group外側transactionの競合後に二子をまとめて再試行する観測であり、製品側にGroup関数の呼出元はない。現行の単独受領の競合処理を検証するテストではない|src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:731; tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:725; .github/workflows/ci.yml:33: 削除可
- CASE|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts|739|削除可|子ロック競合後のGroupオーナー再試行とGroup結果を検査する。製品側にGroup関数の呼出元はなく、現行Webのcaller-owned競合伝播は別の固定テストがある|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:739; tests/unit/awop-06-02-claim-reservation-transaction.test.ts:312; src/control-server/task-assignment/web-self-task-receipt.ts:151; .github/workflows/ci.yml:33: 削除可
- CASE|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts|811|削除可|cleanup競合からGroupオーナーが再試行するGroup固有の観測。製品側にGroup関数の呼出元はなく、現行Webのtransaction所有者の再試行を検査していない|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:811; src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:749; .github/workflows/ci.yml:33: 削除可
- CASE|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts|830|未判定|担当者不一致時の拒否は共通の受領eligibilityに関係するが、担当者・解決手順のassertionはGroup専用の結果投影に対するもの。共通判定の同入力を固定テストが十分検査するか未確認|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:843; src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:341; src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:641; .github/workflows/ci.yml:33: 未判定
- CASE|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts|878|未判定|競合による受領拒否は現行の共通eligibilityにも関係するが、指定テストが検査する理由の投影はGroup結果。共通判定の同じ競合入力と書込みなしをカバーする固定代替を確認できていない|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:903; src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:341; .github/workflows/ci.yml:33: 未判定
- CASE|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts|935|削除可|人工的なTask読取失敗後、Group結果のassigneeがnullになることを検査する。製品側からGroup関数は呼ばれず、現行WebのDB故障応答を通らない|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:935; tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:218; src/control-server/task-assignment/web-self-task-receipt.ts:56; .github/workflows/ci.yml:33: 削除可
- CASE|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts|977|削除可|同一担当の二子をGroup入口にまとめて渡し、harness上にgroup assignmentを作らないことを検査する。現行Webの単独Task受領ではこのGroup処理を使わない|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:989; src/control-server/task-assignment/web-self-task-receipt.ts:151; .github/workflows/ci.yml:33: 削除可
- CASE|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts|1044|未判定|未割当子の拒否は共通eligibilityを通る一方、兄弟の成功維持は未使用Group入口の観測。未割当拒否について同等の固定代替を確認できていない|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:1060; src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:341; .github/workflows/ci.yml:33: 未判定
- CASE|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts|1095|残す|Viewerのeligibilityを共通Claim処理へ渡し、拒否とClaim・Lease・Reservation・Execution・Outboxの不在を観測する。共通判定の回帰は現行受領にも影響し、同入力と観測の固定代替は確認できていない|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:1100; src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:341; src/control-server/task-assignment/web-self-task-receipt.ts:151; .github/workflows/ci.yml:33: 残す
- CASE|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts|1135|残す|Execution作成失敗を注入し、共通のtransaction-bound Claimで部分書込みを巻き戻す観測を含む。Web受領もtransaction clientで同じClaim処理を呼ぶ。兄弟保持だけを根拠とする判定ではない|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:1140; tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:1160; src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-runtime.ts:114; src/control-server/task-assignment/web-self-task-receipt.ts:151; .github/workflows/ci.yml:33: 残す
- CASE|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts|1180|残す|Outbox identity conflictを共通Claim処理がreservation conflictへ変換し、途中の書込みを戻す観測を含む。変換の回帰は現行受領の応答に影響し、同一故障の固定代替は確認できていない|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:1189; tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:294; src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:719; src/control-server/task-assignment/web-self-task-receipt.ts:61; .github/workflows/ci.yml:33: 残す
- CASE|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts|1226|削除可|Groupの親contextと子contextの不一致をGroup準備段階で拒否する観測。製品側にGroup関数の呼出元はなく、現行単独入口のProject認可を検査していない|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:1237; tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:1252; src/control-server/task-assignment/web-self-task-receipt.ts:74; .github/workflows/ci.yml:33: 削除可
- CASE|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts|1263|削除可|未発行の子contextをGroup準備段階で拒否し、兄弟を進める観測。現行Web入口は自らProjectContextを作り、未使用のGroup関数を呼ばない|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:1286; tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:1319; src/control-server/task-assignment/web-self-task-receipt.ts:74; .github/workflows/ci.yml:33: 削除可
- CASE|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts|1341|未判定|担当者不一致の共通ClaimエラーとGroup結果への理由・担当者の投影を検査する。後者は未使用Group固有だが、共通Claim拒否の同条件を固定代替が検査するか未確認。830も削除候補なので固定代替として扱わない|tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:1341; tests/unit/awop-06-04-child-task-receipt-transaction.test.ts:830; src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:641; .github/workflows/ci.yml:33: 未判定

## Findings

- 報告（未検証）: 前回台帳の移設条件は確認した。Group関数は調査範囲のsrcでは定義のみで、直接の呼出しは対象unitとintegrationテストに見つかった。
- 報告（未検証）: Group入口が未使用でも、そこから呼ばれるclaimTaskInTransactionとtransaction-bound savepointは現行Web受領で使われる。その共通経路に対する有効な観測は区別して判定した。
- 報告（未検証）: 通常PR検証はRUN_DATABASE_INTEGRATION=0でnpm run checkを実行する。今回の判定は静的調査であり、DBを使うテストを代替として成功扱いしていない。

## Follow-up

- 未判定6件は、現行呼出元と同じ入力・観測を持つ固定テストの本体および通常CIでの実行を追加調査する。
