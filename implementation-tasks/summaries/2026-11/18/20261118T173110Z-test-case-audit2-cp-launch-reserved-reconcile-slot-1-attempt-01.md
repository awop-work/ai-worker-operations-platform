# test-case-audit2-cp-launch-reserved-reconcile 実行Summary

- Task: test-case-audit2-cp-launch-reserved-reconcile
- Worker: slot-1
- Attempt: 20d2963d-455e-4ae0-a70a-bcbaadad9d95
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-18T17:31:10.179Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定38宣言を静的に照合した。親テストとその動的サブテスト宣言は同じ判定としてまとめた。製品経路上の故障を検出するケースは保持し、重複または内部の読み取り順だけを検査するケースは削除可能性を示した。テストや実DBは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|187|削除可|他Projectの観測をIN_DOUBTにする同じ入力と理由は254の統合ケースでも検証され、誤ったTask確定を防ぐ観測が残る|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:254,287,303,313; src/control-server/persistence/worker-task-proposal-reservation-reconciliation-domain.ts:613: 静的照合
- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|210|残す|再起動時のRESERVEDを既存Taskに確定し、同一インスタンスの並行呼出しと再実行で重複作成を防ぐ|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:220; src/control-server/persistence/worker-task-proposal-reservation-reconciliation.ts:805; requirements/10-deployment-and-quality.md:119: 静的照合
- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|240|残す|別インスタンスが同じRESERVEDを競合更新する場合、CAS後の再読込で収束できなければ再起動が不必要に停止し得る|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:245; src/control-server/persistence/worker-task-proposal-reservation-reconciliation.ts:708: 静的照合
- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|254|残す|Taskやhandoffの証拠不足、別Project、reader障害時に誤確定せずIN_DOUBTと書込み禁止を維持する|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:255,298; src/control-server/persistence/worker-task-proposal-reservation-reconciliation.ts:816; requirements/10-deployment-and-quality.md:119: 静的照合
- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|318,326|残す|不正理由を拒否し、RESERVEDだけをCAS更新し終端状態を変更しない。誤更新や不正な理由の永続化を検出する|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:338; src/control-server/persistence/worker-task-proposal-reservation-reconciliation.ts:548,600: 静的照合
- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|377|残す|未知の永続statusを受け取った際に更新せず失敗することを検査する。getterの読取順自体ではなく未知状態の拒否と無変更が必要|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:378,387,397; src/control-server/persistence/worker-task-proposal-reservation-reconciliation-domain.ts:286: 静的照合
- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|403,410|残す|Task IDを伴う未確定・解放済み行の扱いを分け、RESERVEDからの安全な遷移と終端行の不変性を確認する|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:404,420; src/control-server/persistence/worker-task-proposal-reservation-reconciliation.ts:548,570: 静的照合
- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|446,459|残す|statusとTask ID・時刻が矛盾する行を遷移前に拒否する。壊れた永続状態を正常な確定や解放と誤認しないための検査|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:447,469; src/control-server/persistence/worker-task-proposal-reservation-reconciliation-domain.ts:302: 静的照合
- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|487|残す|観測された親Executionが予約と異なる場合に他のTaskを誤って確定せずfenceを閉じる|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:490,497; src/control-server/persistence/worker-task-proposal-reservation-reconciliation-domain.ts:620: 静的照合
- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|511|残す|IN_DOUBTを再起動時に再列挙し、証拠不足時は停止、後に証拠が揃えば確定して再開する|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:524,538; src/control-server/persistence/worker-task-proposal-reservation-reconciliation.ts:805,845: 静的照合
- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|552|残す|IN_DOUBTからの並行確定はRESERVEDとは別の更新経路を通り、競合時に収束しなければ復旧が停止する|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:552; src/control-server/persistence/worker-task-proposal-reservation-reconciliation.ts:639,708: 静的照合
- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|566|残す|Taskなしの明示的なServer解放証拠でIN_DOUBTをRELEASEDにしfenceを開く。誤って永久停止またはTaskを作成する故障を検出する|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:568,583; src/control-server/persistence/worker-task-proposal-reservation-reconciliation-domain.ts:669; src/control-server/persistence/worker-task-proposal-reservation-reconciliation.ts:742: 静的照合
- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|595|残す|Controllerが未解決IN_DOUBTを含む場合、実行側の照合が成功しても外部書込みを禁止する|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:597,609; src/control-server/workflow/controller-restart-reconciliation.ts:576; requirements/10-deployment-and-quality.md:119: 静的照合
- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|620|残す|ControllerがRESERVEDを起動時fenceに含め、照合完了後にだけ開くことを確認する|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:624,631; src/control-server/workflow/controller-restart-reconciliation.ts:576: 静的照合
- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|644|統合後削除可|起動後にlive fenceが閉じる場合にControllerがBLOCKEDとなる観測は必要だが、getterを厳密に2回読むことは製品要件ではない。620へ起動後のfence閉鎖とBLOCKEDの検査を追加してから削除する|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:620,644,667; src/control-server/workflow/controller-restart-reconciliation.ts:593: 静的照合
- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|674|残す|実製品compositionでfence閉鎖時にsnapshot読取・Gate・handoffへ進まない。未照合のまま子Taskが開始される故障を検出する|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:678,713; src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-production-composition.ts:1; requirements/10-deployment-and-quality.md:119: 静的照合
- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|724|残す|起動時の列挙失敗と更新失敗で安全側に倒れ、内部エラー詳細を外に出さず予約を変更しない|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:724,739; src/control-server/persistence/worker-task-proposal-reservation-reconciliation.ts:786,859: 静的照合
- CASE|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts|750|残す|独立した照合インスタンスのfenceと初期化を分離し、片方の起動で他方の書込みを許さない|tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:755,763; src/control-server/persistence/worker-task-proposal-reservation-reconciliation.ts:845: 静的照合
- CASE|tests/unit/awop-06-03-claim-reservation-faults.test.ts|239|残す|preflightで未検出の新規受領時、Eligibility読取前に境界をロックする。競合状態のままClaimを作成する故障を検出する|tests/unit/awop-06-03-claim-reservation-faults.test.ts:239,269; src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:444; requirements/06-task-assignment.md:39: 静的照合
- CASE|tests/unit/awop-06-03-claim-reservation-faults.test.ts|284|残す|preflight後のロック境界で既存受領が見つかった場合、再評価で拒否せず同じ受領を返す近接unit経路を検査する|tests/unit/awop-06-03-claim-reservation-faults.test.ts:284,294; src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:448,482: 静的照合
- CASE|tests/unit/awop-06-03-claim-reservation-faults.test.ts|306,337|削除可|どちらも非durableのdoubleでロック後replayが先に返るためEligibility readerが呼ばれない。284が同じ未呼出しと返却IDを検査する|tests/unit/awop-06-03-claim-reservation-faults.test.ts:284,306,337; src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:452,482: 静的照合
- CASE|tests/unit/awop-06-03-claim-reservation-faults.test.ts|355|残す|preflight後に競合受領が見つかりpayloadが変化している場合、既存受領を誤って成功扱いせずconflictを返す|tests/unit/awop-06-03-claim-reservation-faults.test.ts:355,369; src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts:235,277: 静的照合
- CASE|tests/unit/awop-06-03-claim-reservation-faults.test.ts|380|残す|ロック後も既存受領がなくEligibilityが拒否する場合、本来の拒否を維持する。誤った成功や別エラーへの置換を検出する|tests/unit/awop-06-03-claim-reservation-faults.test.ts:380,389; src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:482: 静的照合
- CASE|tests/unit/awop-06-03-claim-reservation-faults.test.ts|399|残す|直列化競合による再試行後に先行受領が現れた場合、再度replayを確認して同じ結果に収束する|tests/unit/awop-06-03-claim-reservation-faults.test.ts:399,404; src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:417,703: 静的照合
- CASE|tests/unit/awop-06-03-claim-reservation-faults.test.ts|433|残す|既存受領の再送でClaim、Lease、Reservation、Execution、versionと期限を元の結果として返す。誤った再送結果や重複受領を防ぐ|tests/unit/awop-06-03-claim-reservation-faults.test.ts:433,447; src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts:277; requirements/06-task-assignment.md:33: 静的照合
- CASE|tests/unit/awop-06-03-claim-reservation-faults.test.ts|459|残す|既存のdurable receiptに対するpayload変更をconflictにする。355はpreflightで未発見だった競合経路であり入口が異なる|tests/unit/awop-06-03-claim-reservation-faults.test.ts:355,459; src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:425; src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts:242: 静的照合
- CASE|tests/unit/awop-06-03-claim-reservation-faults.test.ts|479|残す|同じ操作IDでも期待Task versionが変わった再送を拒否し、古い受領結果を別の操作として再利用しない|tests/unit/awop-06-03-claim-reservation-faults.test.ts:479,493; src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts:246: 静的照合
- CASE|tests/unit/awop-06-03-claim-reservation-faults.test.ts|503|残す|serialization/deadlockだけを上限まで再試行し、その後version conflictを返す。競合時の永久再試行や誤分類を検出する|tests/unit/awop-06-03-claim-reservation-faults.test.ts:503; src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:703: 静的照合
- CASE|tests/unit/awop-06-03-claim-reservation-faults.test.ts|518|残す|非競合DB障害を再試行せず汎用エラーへ変換する。曖昧なcommit失敗の反復や内部詳細の漏出を防ぐ|tests/unit/awop-06-03-claim-reservation-faults.test.ts:518; src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:703: 静的照合
- CASE|tests/unit/awop-06-03-claim-reservation-faults.test.ts|538|残す|INVALIDATEDかつ必須受領データ欠落時にpersistence errorを優先する。壊れた保存結果を通常の再送競合と誤認しない|tests/unit/awop-06-03-claim-reservation-faults.test.ts:538; src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts:207,277: 静的照合
- CASE|tests/unit/awop-06-03-claim-reservation-faults.test.ts|556|残す|完全なINVALIDATED受領を再送した場合にreplay conflictとして拒否し、解除された受領を復活させない。getter読取回数より結果が重要|tests/unit/awop-06-03-claim-reservation-faults.test.ts:556; src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts:277; requirements/06-task-assignment.md:37: 静的照合
- CASE|tests/unit/awop-06-03-claim-reservation-faults.test.ts|569|削除可|必須field欠落時のpersistence errorは538が同じexecution_claim_idの欠落で検査する。後続getterを読まない順序自体に製品上の影響は確認できない|tests/unit/awop-06-03-claim-reservation-faults.test.ts:538,569; src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts:207: 静的照合
- CASE|tests/unit/awop-06-03-claim-reservation-faults.test.ts|584|残す|TaskとQueueの結果versionが期待値の増分でない保存済み受領を拒否し、不整合な受領結果を再送しない|tests/unit/awop-06-03-claim-reservation-faults.test.ts:584; src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts:214: 静的照合
- CASE|tests/unit/awop-06-03-claim-reservation-faults.test.ts|597|統合後削除可|ExecutionのRunnerが再送と異なる場合のconflictは必要だがClaim getterの読取回数は内部順序に依存する。459へexecution_runner_id不一致の完全な保存行とconflict検査を追加してから削除する|tests/unit/awop-06-03-claim-reservation-faults.test.ts:459,597; src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts:250: 静的照合

## Findings

- 報告（未検証）: 指定行は最初のファイル21宣言、2番目のファイル17宣言で、各行を一度ずつ判定した。
- 報告（未検証）: 284、306、337のdoubleは実Prismaのdurable ABSENT preflight経路を再現しない。実経路ではロック後にEligibilityを読み、その拒否後にreplayを確認する分岐があるため、これらのunitケースの成功をその分岐の検証済みとは扱えない。根拠: src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:452。
- 報告（未検証）: 並行照合テストはfake storeによるCASの振る舞いを検査しており、実DBの競合やトランザクション分離の実証ではない。今回の判定は指定テストの削除可否に限る。

## Follow-up

- なし
