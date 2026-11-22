# test-case-audit2-cp-queue-claim-and-eligibility-2 実行Summary

- Task: test-case-audit2-cp-queue-claim-and-eligibility-2
- Worker: slot-3
- Attempt: 4c985509-aedd-46fb-a23a-d37719a72075
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:11:31.468Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f で指定された31宣言を監査した。削除可11件、残す20件。判定は現時点の製品経路と、確認できた近接テストに基づく。実行やファイル変更は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADは指定コミットと一致。作業ツリーに変更なし。
- CASE|tests/unit/awop-06-02-C2-claim-failure-recovery.test.ts|420|残す|受領直前に担当・権限・Queue・Conflict・Versionが変化すると古い判定で受領できるおそれがある。各条件の拒否と副作用なしを確認する|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:495; requirements/06-task-assignment.md:39: 静的照合
- CASE|tests/unit/awop-06-02-C2-claim-failure-recovery.test.ts|434|残す|事前判定後のTask更新競合で条件付き更新が失敗した際に受領を作らないことを確認する|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:550; requirements/12-acceptance-scenarios.md:29: 静的照合
- CASE|tests/unit/awop-06-02-C2-claim-failure-recovery.test.ts|447|残す|Outbox作成途中の失敗でClaimなどが部分的に残ると受領不能や不整合を招く。模擬Transactionの確認であり実DBのrollback証明ではない|tests/unit/awop-06-02-C2-claim-failure-recovery.test.ts:447; requirements/06-task-assignment.md:43: 静的照合
- CASE|tests/unit/awop-06-02-C2-claim-failure-recovery.test.ts|460|残す|Transaction競合後の再試行が部分結果を重複させると二重実行につながる。近い実DBテストは再試行上限とエラー分類であり、成功時の全副作用1件を同条件で確認しない|tests/integration/awop-06-03-same-task-concurrency.test.ts:1133; requirements/06-task-assignment.md:41: 静的照合
- CASE|tests/unit/awop-06-02-C2-claim-failure-recovery.test.ts|487|残す|競合による再試行の間に権限が失効した場合、最初の適格性を使い回すと不正受領できる|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:495; requirements/06-task-assignment.md:39: 静的照合
- CASE|tests/unit/awop-06-02-C2-claim-failure-recovery.test.ts|505|削除可|成功応答の再送で同一Receiptを返し副作用を増やさない条件は実DBテストが同じ結果と全件数を確認する|tests/integration/awop-06-03-same-task-concurrency.test.ts:1050; tests/integration/awop-06-03-same-task-concurrency.test.ts:1110: 静的照合。代替の実DBテストは専用DB条件が必要。
- CASE|tests/unit/awop-06-02-C2-claim-failure-recovery.test.ts|538|残す|担当変更などで無効化したReceiptの元操作再送が旧実行を復活させると、解放済みClaimと実行指示が不整合になる|src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts:277; requirements/06-task-assignment.md:37: 静的照合
- CASE|tests/unit/awop-06-02-C2-claim-failure-recovery.test.ts|553|残す|Conflict判定の正規拒否と同文の別エラーを取り違えると障害が受領不可として隠される|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:510; src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:522: 静的照合
- CASE|tests/unit/awop-06-07-runner-binding.test.ts|211|削除可|複数候補からの選択とLease・Executionの固定を検査するが、選択関数にsrc内呼び出しがない。実Web受領はDBから候補を解決して別途Bindingを構築する|src/control-server/task-assignment/runner-selection/runner-selection.ts:439; src/control-server/task-assignment/web-self-task-receipt.ts:87; src/control-server/task-assignment/web-self-task-receipt.ts:139: 静的照合。現行製品経路のRunner Binding検証を削除する判断ではない。
- CASE|tests/unit/awop-06-07-runner-binding.test.ts|234|削除可|複数Runner間で可用性条件を混ぜるケースを未接続の選択関数で検査している。製品経路のBinding・Provider・停止状態は別の実DBケースが扱う|src/control-server/task-assignment/runner-selection/runner-selection.ts:439; tests/integration/web-self-task-receipt.test.ts:137: 静的照合
- CASE|tests/unit/awop-06-07-runner-binding.test.ts|262|削除可|満杯Runnerの枠を別Runnerから借りるケースは未接続の選択関数に対する検査。製品経路ではRunner枠拒否を別途検査する|src/control-server/task-assignment/runner-selection/runner-selection.ts:439; tests/integration/web-self-task-receipt.test.ts:158: 静的照合。代替は複数候補の同一条件を証明するものではなく、削除理由は対象関数の未接続。
- CASE|tests/unit/awop-06-07-runner-binding.test.ts|282|削除可|候補順の安定性と異なるRunner・Execution・Session・Generationの結果拒否を検査するが、対象の選択関数と結果照合関数はいずれもsrc内に呼び出しがない|src/control-server/task-assignment/runner-selection/runner-selection.ts:439; src/control-server/task-assignment/runner-selection/runner-selection.ts:552: 静的照合。実際のResult受理境界の検証は維持する必要がある。
- CASE|tests/unit/awop-06-07-runner-binding.test.ts|345|削除可|異なるTaskの候補混在を未接続の選択関数で拒否する検査であり、現在のWeb受領は対象TaskのRepositoryから候補を取得する|src/control-server/task-assignment/runner-selection/runner-selection.ts:439; src/control-server/task-assignment/web-self-task-receipt.ts:80: 静的照合
- CASE|tests/unit/awop-06-09-r4-safety-product-paths.test.ts|14|削除可|有効なRunner stop結果を停止証明として扱う条件は実DB製品経路でResult受領、Safety dispatch後のLease解放まで確認される|tests/integration/awop-06-09-r4-safety-product-paths.test.ts:758; tests/integration/awop-06-09-r4-safety-product-paths.test.ts:777; tests/integration/awop-06-09-r4-safety-product-paths.test.ts:802: 静的照合。代替の実DBテストは専用DB条件が必要。
- CASE|tests/unit/awop-06-09-r4-safety-product-paths.test.ts|33|残す|停止結果の欠落や不完全なSAFE_STOPを証明として扱うと停止前にLeaseを解放し得る。近接実DBテストは欠落とSTOP_REQUESTEDを確認するが、不完全なSAFE_STOP形状は同一ではない|tests/integration/awop-06-09-r4-safety-product-paths.test.ts:836; src/control-server/task-assignment/queue/waiting-lease-release-policy.ts:285: 静的照合
- CASE|tests/unit/awop-06-09-r4-safety-product-paths.test.ts|44|残す|Runnerの通常Command取得が永続Safety行を通常コマンドとして返したり、その行で後続Commandを遮ったりすると配送が壊れる|src/control-server/runner-transport/task-transport.ts:1112; requirements/06-task-assignment.md:102: 静的照合
- CASE|tests/unit/awop-06-assignment-principal-guard.test.ts|11|削除可|不正なclient・clockは外部要求ではなく内部の起動時構成であり、製品の受領・認可境界で到達する故障条件を示さない|src/control-server/task-assignment/cli-task-receipt-production.ts:1201; src/control-server/runner-transport/task-transport.ts:3596: 静的照合
- CASE|tests/unit/awop-06-assignment-principal-guard.test.ts|22|残す|失効Session、別ユーザー、Restore Generation不一致、期限到達時に割当情報へ進むと失効済み主体が操作できる|src/control-server/persistence/task-assignee-repository.ts:106; requirements/06-task-assignment.md:37: 静的照合
- CASE|tests/unit/awop-06-assignment-principal-guard.test.ts|54|残す|Web自己割当後に受領が拒否された場合、割当とAuditを確定すると同一Transactionの要件を破る。模擬rollbackの確認であり実DB保証とは区別する|src/control-server/persistence/task-assignee-repository.ts:305; requirements/06-task-assignment.md:33: 静的照合
- CASE|tests/unit/awop-06-assignment-principal-guard.test.ts|88|残す|不正なRunner主体で受領・再開処理に入ると本人とSessionの境界を破り得る。入力へのアクセスやDB処理より先に拒否する|src/control-server/task-assignment/cli-task-receipt-production.ts:577; src/control-server/task-assignment/cli-task-receipt-production.ts:1214; requirements/06-task-assignment.md:41: 静的照合
- CASE|tests/unit/awop-06-assignment-principal-guard.test.ts|150|削除可|拒否は書き込み前の適格性読取Transactionで発生し、commitではなくrollbackしたという模擬イベント自体に永続状態上の差はない。受領拒否の製品条件は別の適格性検査で保持する|src/control-server/task-assignment/cli-task-receipt-production.ts:1245; tests/integration/web-self-task-receipt.test.ts:137: 静的照合。WebテストはCLI入口の完全な代替ではなく、この宣言のrollback順序を削除可と判断。
- CASE|tests/unit/awop-06-assignment-principal-guard.test.ts|160|残す|再開対象の状態が読めない場合にEXECUTION_NOT_RESUMABLEとして拒否できなければ、古いExecutionの再開判断が壊れる|src/control-server/task-assignment/cli-task-receipt-production.ts:1376; requirements/06-task-assignment.md:100: 静的照合。診断observerの例外処理だけを存続理由にはしていない。
- CASE|tests/unit/awop-06-queue-conflict-projection-guard.test.ts|30|削除可|Conflict投影のコピーと凍結を検査するが、投影関数にsrc内呼び出しがなく、現行製品経路でこの変更が受領可否へ到達しない|src/control-server/task-assignment/queue/queue-contract.ts:168: 静的照合
- CASE|tests/unit/awop-06-queue-conflict-projection-guard.test.ts|54|削除可|不正なConflict投影入力の拒否を検査するが、対象関数はsrc内から呼ばれていない。実際のConflict受領境界は維持する|src/control-server/task-assignment/queue/queue-contract.ts:168; src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:510: 静的照合
- CASE|tests/unit/awop-06-queue-conflict-projection-guard.test.ts|71|削除可|未接続の投影関数でgetterの厳密な読取回数・順序を固定しており、現行製品経路の安全性や外部挙動の故障を示さない|src/control-server/task-assignment/queue/queue-contract.ts:168; tests/unit/awop-06-queue-conflict-projection-guard.test.ts:71: 静的照合
- CASE|tests/unit/web-self-task-receipt.test.ts|38|残す|Web自己割当で認証Sessionの本人とProjectを渡しReceiptを返せなければ本人の意思と結果が入口で失われる|tests/unit/web-self-task-receipt.test.ts:38; requirements/06-task-assignment.md:33: 静的照合
- CASE|tests/unit/web-self-task-receipt.test.ts|50|残す|容量拒否時にHTTP応答から安定した理由と再試行時刻が失われると利用者が再試行を判断できない|tests/unit/web-self-task-receipt.test.ts:50; requirements/06-task-assignment.md:43: 静的照合
- CASE|tests/unit/web-self-task-receipt.test.ts|59|残す|異なるOriginや要求中の偽Runner・利用者IDがmutationへ届くとCSRFまたは主体のすり替えにつながる|tests/unit/web-self-task-receipt.test.ts:59; requirements/06-task-assignment.md:33: 静的照合
- CASE|tests/unit/web-self-task-receipt.test.ts|69|残す|Web受領Commandの本人、Version、Executionまたはdigestを改変した証拠を受け入れるとWAITINGやConflict判定の由来を誤認する|src/control-server/task-assignment/web-receipt-provenance.ts:51; src/control-server/runner-transport/task-transport.ts:798; src/control-server/conflict/conflict-decision-application.ts:819: 静的照合
- CASE|tests/unit/web-self-task-receipt.test.ts|86|残す|Admissionエラーを基底Claimエラーとして先に扱うと理由とretryAtが失われ、異なる障害も誤分類される|src/control-server/task-assignment/web-self-task-receipt.ts:56; requirements/06-task-assignment.md:43: 静的照合
- CASE|tests/unit/web-self-task-receipt.test.ts|108|残す|古いGeneration、無効化、WAITING、担当変更または解放済みClaimの再送を成功扱いすると旧受領を復活させ得る。近接テストの権限失効確認はこれら状態の代替ではない|src/control-server/task-assignment/web-self-task-receipt.ts:22; tests/integration/web-self-task-receipt.test.ts:286; requirements/06-task-assignment.md:37: 静的照合

## Findings

- 報告（未検証）: 未接続関数を対象とする削除可判定は、固定コミットのsrc内呼び出しを調べた結果に限定する。将来それらの関数を製品経路へ接続する場合は、その時点で受領条件とResult境界のテストが必要。
- 報告（未検証）: 実DBテストを代替として挙げたケースは、テスト本体を照合した結果であり、この監査では実行していない。

## Follow-up

- なし
