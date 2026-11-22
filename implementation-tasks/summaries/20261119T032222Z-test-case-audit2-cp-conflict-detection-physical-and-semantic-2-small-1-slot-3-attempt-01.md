# test-case-audit2-cp-conflict-detection-physical-and-semantic-2-small-1 実行Summary

- Task: test-case-audit2-cp-conflict-detection-physical-and-semantic-2-small-1
- Worker: slot-3
- Attempt: bb0ad242-978e-47f1-b604-8ce077702dd0
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:22:22.681Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の19宣言を照合した。Queueの純粋評価器は src 内に呼び出し元がなく、当該テストだけでは製品のFIFOや競合判定を保証できない。削除可能という判定は、対応する要件が製品経路で満たされているという判定ではない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f と一致。読み取り専用で調査し、テストは実行していない。
- CASE|tests/unit/awop-07-03-conflict-eligibility-contract.test.ts|353|残す|保存済み5種のDecisionが受領可否・待機・ブロックへ変換される。誤変換は競合中の受領や不要な停止を招く|src/control-server/conflict/conflict-eligibility-contract.ts:141、src/control-server/task-assignment/cli-task-receipt-production.ts:1027、spec/requirements/07-conflict-and-gates.md:124: 照合済み
- CASE|tests/unit/awop-07-03-conflict-eligibility-contract.test.ts|407|残す|Map、Queue、Reservationの版変更後に古いNO_CONFLICTを受領可能とすると競合を見逃す。3種類の変更をEligibilityまで通して観測する|src/control-server/conflict/conflict-decision-application.ts:1125、src/control-server/conflict/conflict-eligibility-contract.ts:158、spec/requirements/07-conflict-and-gates.md:108: 照合済み
- CASE|tests/unit/awop-07-03-conflict-eligibility-contract.test.ts|429|残す|再開時にReservationが解放済みなら再評価が必要。DBテストはapplicationの拒否まででEligibilityのreasonCodeと再評価表示は観測しない|tests/integration/awop-07-03-conflict-decision-apply.test.ts:397、src/control-server/conflict/conflict-decision-application.ts:1105、src/control-server/conflict/conflict-eligibility-contract.ts:158: 照合済み
- CASE|tests/unit/awop-07-03-conflict-eligibility-contract.test.ts|442|削除可|純粋評価結果を型キャストしてEligibilityへ渡す入力はテスト内で作られる。現行受領経路はtransaction-bound結果を直接渡すため、この入力が製品経路に現れる証拠はない|tests/unit/awop-07-03-conflict-eligibility-contract.test.ts:442、src/control-server/task-assignment/cli-task-receipt-production.ts:1031、src/control-server/conflict/conflict-eligibility-contract.ts:144: 照合済み
- CASE|tests/unit/awop-07-03-conflict-eligibility-contract.test.ts|459|統合後削除可|CONFIRMED_CONFLICTの非受領・BLOCKED・理由は353でも確認するが、requiresReevaluation=falseは未確認。353へこのassertionを追加してから削除する|tests/unit/awop-07-03-conflict-eligibility-contract.test.ts:353、tests/unit/awop-07-03-conflict-eligibility-contract.test.ts:459、src/control-server/conflict/conflict-eligibility-contract.ts:105: 照合済み
- CASE|tests/unit/awop-07-03-conflict-eligibility-contract.test.ts|470|削除可|凍結状態と入力の非変更を観測するが、現行受領経路で変更を試みる利用側や、凍結自体を要求する仕様は確認できない。受領可否の実際の変換は353が観測する|tests/unit/awop-07-03-conflict-eligibility-contract.test.ts:353、src/control-server/conflict/conflict-eligibility-contract.ts:141、src/control-server/task-assignment/cli-task-receipt-production.ts:1040: 照合済み
- CASE|tests/unit/awop-07-05-c0-fifo-waiting-rules.test.ts|73|削除可|時刻優先と同時刻時のsequence順を純粋評価器で検証するが、その評価器にsrc内の呼び出し元はない。削除しても現行製品経路の観測は減らない一方、製品FIFOの保証には別途製品経路のテストが必要|src/control-server/task-assignment/queue/queue-ordering.ts:154、src/control-server/task-assignment/queue/queue-ordering.ts:637、src/control-server/task-assignment/queue/queue-repository.ts:1517、spec/requirements/07-conflict-and-gates.md:128: 照合済み
- CASE|tests/unit/awop-07-05-c0-fifo-waiting-rules.test.ts|147|削除可|二つの独立した書込みと両方に重なる後続Taskのfrontierを検証するが、対象評価器は現行srcから呼ばれない。製品での物理・意味上の競合や前任Task表示の保証には製品経路の別テストが必要|tests/unit/awop-07-05-c0-fifo-waiting-rules.test.ts:147、src/control-server/task-assignment/queue/queue-ordering.ts:637、spec/requirements/07-conflict-and-gates.md:112: 照合済み
- CASE|tests/unit/awop-07-05-c0-fifo-waiting-rules.test.ts|185|削除可|先行Task完了後も仕様競合をブロックするべきだが、テストはCONFIRMED_CONFLICTを直接注入し、未接続の評価器だけを呼ぶ。仕様競合の検出や製品受領拒否を保証しない|tests/unit/awop-07-05-c0-fifo-waiting-rules.test.ts:185、src/control-server/task-assignment/queue/queue-ordering.ts:637、spec/requirements/07-conflict-and-gates.md:134: 照合済み
- CASE|tests/unit/awop-07-05-c0-fifo-waiting-rules.test.ts|219|削除可|保留・Queue前ブロックの先行Taskに順番を譲らせる入力は未接続の評価器に与えられる。近いテストは保留解除と時刻も観測するが同じ評価器のため製品経路の代替ではない|tests/integration/awop-07-05-c0-fifo-waiting-rules.test.ts:98、src/control-server/task-assignment/queue/queue-ordering.ts:637、spec/requirements/07-conflict-and-gates.md:132: 照合済み
- CASE|tests/unit/awop-07-05-c0-fifo-waiting-rules.test.ts|268|削除可|ELIGIBLEとWAITING_FOR_TURNが同居する矛盾projectionを手作りする。現行Eligibilityはこの組合せを生成せず、受け手の評価器にもsrc内の呼び出し元がない|tests/unit/awop-07-05-c0-fifo-waiting-rules.test.ts:268、src/control-server/conflict/conflict-eligibility-contract.ts:141、src/control-server/task-assignment/queue/queue-ordering.ts:379: 照合済み
- CASE|tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts|185|残す|Decision取得後にTask版が変わるとWAITING再開時に古い判断を拒否する。変更を見逃せば古い競合判断で新Executionへ進める|src/control-server/workflow/execution-management-read.ts:141、src/control-server/workflow/execution-management-read.ts:612、src/control-server/conflict/conflict-decision-application.ts:1125、spec/requirements/07-conflict-and-gates.md:108: 照合済み
- CASE|tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts|235|残す|CONFLICT待機中に最新Decisionが存在しないとき、TaskStateRepositoryが状態更新前に拒否する。ゲート欠落なら競合未解決のTaskが再開し得る|src/control-server/task-assignment/task-state-repository.ts:1054、src/control-server/task-assignment/task-state-repository.ts:1321、src/control-server/workflow/execution-management-read.ts:148: 照合済み
- CASE|tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts|302|統合後削除可|HUMAN_GATE待機でもDecisionなしの再開を拒否する。235と同じRepository遷移を使うため、235を待機理由の表駆動にして両理由で拒否と更新ゼロを確認すれば削除できる|tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts:235、tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts:302、src/control-server/task-assignment/task-state-repository.ts:1054、spec/requirements/07-conflict-and-gates.md:180: 照合済み
- CASE|tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts|369|削除可|存在しないProjectではTask読取前に停止する。実際のTask検索も複合Project IDで限定され、欠落Taskの拒否は427で観測する。Task読取回数そのものは製品結果ではない|src/control-server/conflict/conflict-snapshot.ts:317、tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts:427、spec/requirements/07-conflict-and-gates.md:122: 照合済み
- CASE|tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts|384|削除可|不正IDと、指定Projectを主キー検索した結果が別Projectになるmockを検査する。後者は現行DB検索の返却条件では発生せず、実際のProject境界はProject付きTask検索で維持される|tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts:384、src/control-server/conflict/conflict-snapshot.ts:313、spec/requirements/07-conflict-and-gates.md:122: 照合済み
- CASE|tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts|398|削除可|異なるProjectの不完全なSnapshotを直接比較する入力を手作りする。Decision適用側は比較前に現在SnapshotとDecisionのProject不一致を拒否し、製品側の読取もProjectで限定する|tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts:398、src/control-server/conflict/conflict-decision-application.ts:1085、src/control-server/conflict/conflict-snapshot.ts:317: 照合済み
- CASE|tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts|406|残す|DB例外に詳細やDBコードが含まれる場合、両Snapshot読取入口で汎用エラーへ変換する。回帰すると内部DB情報が呼び出し元へ漏れる可能性がある|src/control-server/conflict/conflict-snapshot.ts:733、tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts:406: 照合済み
- CASE|tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts|427|残す|Task欠落、参照欠落、退役Nodeを両読取入口で拒否し、それぞれを区別する。古いMap参照を有効と扱えば不正な競合判断に進み得る。近いDBテストは退役Nodeだけを検証する|src/control-server/conflict/conflict-snapshot.ts:721、tests/integration/awop-07-01-conflict-input-scope.test.ts:532、spec/requirements/07-conflict-and-gates.md:108: 照合済み

## Findings

- 報告（未検証）: Queue評価器については、src内の evaluateQueue 呼び出しを検索し、宣言のみを確認した。Queue Repository等の別実装が存在するため、この事実だけで製品のFIFO実装全体の正否は判断していない。
- 報告（未検証）: テスト実行やDB操作は行っていない。判定は指定コミットの静的な証拠に基づく。

## Follow-up

- なし
