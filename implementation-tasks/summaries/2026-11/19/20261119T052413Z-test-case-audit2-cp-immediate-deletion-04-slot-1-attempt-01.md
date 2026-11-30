# test-case-audit2-cp-immediate-deletion-04 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-04
- Worker: slot-1
- Attempt: 9dd60eb5-a99d-429e-986b-ea5e468d5385
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:24:13.871Z

## 実行結果

固定コミットの指定29宣言を確認し、28宣言を現状のまま削除可または残すと判定した。migrationの索引名検査1宣言は、固定の代替と索引名自体の必要性を確認できず未判定とした。ファイル変更、テスト実行、DB接続、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git cat-file -e e093d39b45979b5e05303a6bb7f6600b8e4b0c6f^{commit}: HEADが指定コミットであることを確認。git status --shortの出力は空。
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|2162|残す|production-wire-unavailableの分類は実Runnerの起動障害を見逃す故障に関係し、live検査も分類器を使う。|tests/integration/awop-05-11-c6-live-transport-fixture.ts:1644,1729; tests/integration/awop-05-11-c6-live-transport.test.ts:2180,4376: 判定済み
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|2202,2282,2326,2386|削除可|対象はstartup失敗時のテスト用診断文字列におけるstage・reason・Credential Authority分類とマスキングで、これらの分類結果は製品の受付や永続化を決定しない。2162の製品障害を検出するcategory観測は残す。|tests/integration/awop-05-11-c6-live-transport-fixture.ts:1644,1689,1729; tests/integration/awop-05-11-c6-live-transport.test.ts:1945,2202,2282,2326,2386: 判定済み
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|2728,2753,2841|削除可|拒否接続の識別子、Session履歴の照合・順序分類はテスト失敗時の診断生成に使われる。対象assertionは製品の接続認可やResult受理の成否を検査しない。|tests/integration/awop-05-11-c6-live-transport.test.ts:1692,1877,1945,2728,2753,2841,3896: 判定済み
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|3211|残す|COMPLETEDをcompletedと分類できなければ実Runnerの成功結果をlive検査が失敗扱いする。同じ分類器は製品結果の成功assertionにも使われる。|tests/integration/awop-05-11-c6-live-transport.test.ts:3211,4332,4337: 判定済み
- CASE|tests/integration/awop-05-11-c6-live-transport.test.ts|3258|削除可|DISABLED理由の列挙と未知値の除外は失敗メッセージ用summaryの検査であり、製品結果の成功assertionはstatusを使う。3211の成功分類の観測は残す。|tests/integration/awop-05-11-c6-live-transport.test.ts:3258,4332,4337: 判定済み
- CASE|tests/integration/awop-06-01-eligibility/eligibility.test.ts|431|削除可|現行受付が使うC0の同一入力での決定性と入力非変更は固定のunitテストが検査する。C1理由付けは旧Group経路でのみ使われ、この宣言のC1反復は現行受付の固有観測を追加しない。|tests/unit/awop-06-01-eligibility-input-predicate.test.ts:299; src/control-server/task-assignment/cli-task-receipt-production.ts:1167; src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:381; src/control-server/task-assignment/eligibility-reasons-contract.ts:487: 判定済み
- CASE|tests/integration/awop-06-02-claim-reservation-transaction.test.ts|296|未判定|索引名の存在とrange索引定義の文字列を検査している。active Claim重複拒否の実DB検査はあるが、active Leaseとrange索引の全観測を同じ実行入口で代替する証拠、および名前自体が必要な契約かを確認できなかった。|tests/integration/awop-06-02-claim-reservation-transaction.test.ts:296,445,470: 未判定
- CASE|tests/integration/awop-06-03-same-task-concurrency.test.ts|892|残す|同一操作IDの再送に加え、保存された期待・結果version、lease期限、safe parameters、異なるpayloadの拒否を検査する。応答喪失ケースだけではこれら全ての同一観測を確認できない。|tests/integration/awop-06-03-same-task-concurrency.test.ts:911,923,932,939,1050: 判定済み
- CASE|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts|787|残す|旧Group入口経由だが共通のclaimTaskInTransactionを実DBで呼び、各TaskのAssignee・Runner・Claim・Lease・Reservation・Executionの結合を検査する。誤った結合を検出する同等代替は確認できていない。|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:794,816,851; src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:602,625: 判定済み
- CASE|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts|897|残す|callbackの投影が割当済みでもDB上は未割当の入力で共通受領処理が拒否し、副作用を作らないことを検査する。DBの実Assigneeを無視する故障を検出できる。|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:897,905,916,923; src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:625: 判定済み
- CASE|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts|950|残す|DB上の現在の担当者と要求者が異なる場合に共通受領が拒否し、受領行を作らない入力を検査する。同じDB条件の固定代替は確認できていない。|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:950,959,970,977; src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:625: 判定済み
- CASE|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts|989|削除可|不正ProjectをGroupの子入力に混ぜ、旧Groupの拒否結果と兄弟の会計を検査する。Group入口は製品src内に呼出元がなく、このGroup固有の出力・兄弟会計は現行入口の観測ではない。|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:989,1014,1025; src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:699: 判定済み
- CASE|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts|1065|残す|共通受領の競合失敗後にTaskとQueueの状態・versionを戻し、部分的な受領行を残さないことを実DBで検査する。旧Group会計だけではない。|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1065,1089,1096,1112,1123; src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:625: 判定済み
- CASE|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts|1129|残す|未解決依存の子を共通受領処理が拒否しTaskをREADYのまま保つことを実DBで検査する。同入力の固定代替は確認できていない。|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1129,1148,1155,1176; src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:625: 判定済み
- CASE|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts|1182|削除可|同時Group受付の勝者・敗者とGroup単位の重複防止を検査する。旧Group入口は製品から呼ばれず、共通受領の同時再送は別の実DBテストで検査される。|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1182,1207,1228; src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:699; tests/integration/awop-06-03-same-task-concurrency.test.ts:969,1036: 判定済み
- CASE|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts|1259|残す|ABSENT preflight後に先行受付が確定し、readerが受領不可になっても同一receiptへ収束する。共通受領の失効・再送競合を検出し、同じreader条件の固定代替は未確認。|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1259,1277,1305,1327; src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:625; tests/integration/awop-06-03-same-task-concurrency.test.ts:1036: 判定済み
- CASE|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts|1346|残す|確定後にpayloadを変えた再送を拒否し、既存outbox digestを保持する。共通受領のリプレイ衝突と永続結果の不変性を実DBで観測する。|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1346,1373,1383,1395; src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:625; tests/integration/awop-06-03-same-task-concurrency.test.ts:939: 判定済み
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|789|残す|呼出側transaction内でresume失敗を捕捉した後、部分書込みを戻し、無関係な更新をcommitできることを検査する。savepoint不備を検出する。|tests/integration/awop-06-08-resume-priority-execution.test.ts:789,810,824; src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts:786: 判定済み
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|832|残す|Execution作成後の検証読取り失敗を注入し、作成済みExecutionを含む全書込みのrollbackと外側transactionの継続を検査する。789は別の失敗点。|tests/integration/awop-06-08-resume-priority-execution.test.ts:832,853,863,869,889; src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts:786: 判定済み
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|897|残す|restore再関連付け後の読取り例外に加え、Execution・Leaseの複数identity不一致でrollbackを検査する。1110のClaim version不一致とは入力が異なる。|tests/integration/awop-06-08-resume-priority-execution.test.ts:897,924,936,985,995; src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts:676,686,700: 判定済み
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|1110|残す|restore時のClaim CAS前と再読込み時にversion競合を注入し、全書込みを戻しつつ外側transactionをcommitする。897の例外・identity不一致ではCAS競合を代替しない。|tests/integration/awop-06-08-resume-priority-execution.test.ts:1110,1115,1140,1156,1160; src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts:656,676,786: 判定済み
- CASE|tests/integration/awop-07-05-c0-fifo-waiting-rules.test.ts|69,98|削除可|どちらも製品src内に呼出元がないevaluateQueueへ合成projectionを渡す。98は復帰時の末尾を自分で設定しており、実requeueを実行しないため、これらの観測は現行受付・Queueの故障を検出しない。|tests/integration/awop-07-05-c0-fifo-waiting-rules.test.ts:69,74,98,118,126; src/control-server/task-assignment/queue/queue-ordering.ts:637; src/control-server/task-assignment/cli-task-receipt-production.ts:966; spec/requirements/07-conflict-and-gates.md:126,274: 判定済み
- CASE|tests/integration/awop-07-07-c2-gate-auth-race.test.ts|282|残す|DB統合が有効なのに専用DB URLが不正な場合、このassertionがなければ後続ケースはskipされ得る。製品DB検証が設定不備のまま成功扱いになる故障を防ぐ同入口の固定代替は確認できていない。|tests/integration/awop-07-07-c2-gate-auth-race.test.ts:15,35,267,282; .github/actions/run-product-database-gates/action.yml:34; .github/workflows/ci.yml:90: 判定済み

## Findings

- 報告（未検証）: 旧台帳の「統合後削除可」は移設条件付きの判断であり、その条件を満たしたことを意味しない。旧Group経由でも共通の現行受領処理を実際に検査するケースは、固有の故障観測がある場合に残すとした。
- 報告（未検証）: テスト専用診断については、liveテストの成否判定に使われる分類と、失敗メッセージだけに使われる分類を区別した。
- 報告（未検証）: 実行入口は関連CI定義を読み取って確認した。DBテストの実行結果や、未判定の索引検査の代替については主張していない。

## Follow-up

- 296について、索引名を参照する現行実装または運用契約と、active Lease・range制約を同じDBゲートで実際に拒否させる固定テストを確認する。
