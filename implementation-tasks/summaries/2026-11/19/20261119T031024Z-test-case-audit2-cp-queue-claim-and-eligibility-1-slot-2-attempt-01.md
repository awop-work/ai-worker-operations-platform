# test-case-audit2-cp-queue-claim-and-eligibility-1 実行Summary

- Task: test-case-audit2-cp-queue-claim-and-eligibility-1
- Worker: slot-2
- Attempt: 649efe0a-069b-4447-95cc-9fd7d863b7d9
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:10:24.524Z

## 実行結果

指定32宣言を固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f で照合した。29宣言は残すか削除可を判断し、3宣言は製品経路または代替範囲の確認不足により未判定とした。DBや実アプリの操作、テスト実行、ファイル変更は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 対象コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f と一致。
- CASE|tests/integration/awop-06-01-eligibility/eligibility.test.ts|381|削除可|正常入力のC0・C1結果と選択Runnerの一致を確認するが、projectionの結合はテスト内のオブジェクト展開であり製品の結合経路ではない。正常結果は代替で確認できる|tests/integration/awop-06-01-eligibility/eligibility.test.ts:225、tests/unit/awop-06-01-eligibility-input-predicate.test.ts:235、tests/unit/awop-06-01-eligibility-reasons-contract.test.ts:240: 読み取り照合
- CASE|tests/integration/awop-06-01-eligibility/eligibility.test.ts|401|残す|Project境界、Viewer、Runner条件などの代表的拒否について、理由と次の担当者を一緒に検証する。誤ると拒否理由の案内が不適切になる|tests/integration/awop-06-01-eligibility/eligibility.test.ts:244、src/control-server/task-assignment/eligibility-reasons-contract.ts:143、requirements/06-task-assignment.md:39: 読み取り照合
- CASE|tests/integration/awop-06-01-eligibility/eligibility.test.ts|431|未判定|同じ入力でC0・C1を繰り返し、入力が不変であることを確認する。C0の代替はあるが、C1の正常入力について入力不変まで含む代替を特定できていない|tests/unit/awop-06-01-eligibility-input-predicate.test.ts:299、tests/unit/awop-06-01-eligibility-reasons-contract.test.ts:351、src/control-server/task-assignment/eligibility-reasons-contract.ts:487: 読み取り照合
- CASE|tests/integration/awop-06-02-claim-reservation-transaction.test.ts|340|残す|再承認がProjectロックを先に取得した場合、受領が待機した後に古い判断を拒否し副作用を残さないことを、所有トランザクションの両形態で確認する。壊れると再承認待ちのRequestを受領できる|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:102、src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:448、requirements/06-task-assignment.md:39: 読み取り照合
- CASE|tests/integration/awop-06-03-overlap-fault-concurrency.test.ts|285|残す|異なるTaskが重複WRITE予約を同時取得しようとする。両方成功すると競合する変更を並行実行するため、実DBで片方だけの成立と関連行数を確認する|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:363、requirements/06-task-assignment.md:39: 読み取り照合
- CASE|tests/integration/awop-06-03-overlap-fault-concurrency.test.ts|319|残す|受領トランザクションの読取境界でMap Versionが変わった場合に古い選択を拒否する。壊れると古いMapに基づく予約が残る|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:495、src/control-server/task-assignment/eligibility-input-predicate.ts:222、requirements/06-task-assignment.md:39: 読み取り照合
- CASE|tests/integration/awop-06-05-queue-ordering.test.ts|294|残す|異なる承認済みTaskの同時投入で一意な順序とサーバー時刻を確認する。順序割当が競合するとFIFOが不安定になる|src/control-server/task-assignment/queue/queue-repository.ts:1445、src/control-server/task-assignment/queue/queue-repository.ts:1517、requirements/06-task-assignment.md:102: 読み取り照合
- CASE|tests/integration/awop-06-05-queue-ordering.test.ts|331|残す|依存Taskの完了・キャンセルを読み直し、待ち順を保持しつつ手動保留の再投入を末尾に置く。誤ると依存未完了の実行や順序の逆転が起きる|tests/integration/awop-06-05-queue-ordering.test.ts:360、src/control-server/task-assignment/queue/queue-repository.ts:1465、requirements/06-task-assignment.md:102: 読み取り照合
- CASE|tests/integration/awop-06-05-queue-ordering.test.ts|393|残す|既存の有効Queue行があるTaskへの並行再投入を拒否し、有効行を一つに保つ。294行は異なるTaskの投入であり、この制約を代替しない。なお本テストは両操作が拒否されるケースであり、空のQueueへの競合や連番欠落の不存在までは証明しない|tests/integration/awop-06-05-queue-ordering.test.ts:294、tests/integration/awop-06-05-queue-ordering.test.ts:420、tests/integration/awop-06-05-queue-ordering.test.ts:427: 読み取り照合
- CASE|tests/integration/awop-06-07-runner-binding.test.ts|229|残す|同一Userの複数Runnerのうち停止中の候補を除き、受領可能なRunnerとそのLease・Execution bindingを選ぶ。誤ると停止中Runnerへの実行指示につながる|src/control-server/task-assignment/runner-selection/runner-selection.ts:439、requirements/06-task-assignment.md:39: 読み取り照合
- CASE|tests/integration/awop-06-07-runner-binding.test.ts|253|残す|BindingとAdapterが別Runnerに分かれている場合に候補全体を拒否する。条件を候補間で合算すると適合しないRunnerが選ばれる|src/control-server/task-assignment/eligibility-input-predicate.ts:300、src/control-server/task-assignment/runner-selection/runner-selection.ts:297: 読み取り照合
- CASE|tests/integration/awop-06-07-runner-binding.test.ts|279|残す|別Runner、古いSession、古いRestore GenerationやExecutionの結果を選択済みbindingと照合して拒否する。354行は古いSessionとRestore Generationを代替しない|tests/integration/awop-06-07-runner-binding.test.ts:354、src/control-server/task-assignment/runner-selection/runner-selection.ts:552: 読み取り照合
- CASE|tests/integration/awop-06-07-runner-binding.test.ts|354|残す|選択bindingを受領に渡しLease・Execution・OutboxとResult照合に接続する。途中でRunnerやSessionが変わると別実行の結果を受け付け得る。DB部分はモックである|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:641、src/control-server/task-assignment/runner-selection/runner-selection.ts:552、tests/integration/awop-06-02-claim-reservation-transaction.test.ts:309: 読み取り照合
- CASE|tests/integration/awop-06-07-runner-binding.test.ts|488|未判定|非同期読取の待機中に呼出元がbindingを書き換えても受領時の値を使うテストだが、製品の呼出元で同じ参照が並行変更され得るかを確認しきれていない。到達可能性の確認が削除判断に必要|tests/integration/awop-06-07-runner-binding.test.ts:558、tests/integration/awop-06-07-runner-binding.test.ts:571、src/control-server/task-assignment/web-self-task-receipt.ts:151、src/control-server/task-assignment/cli-task-receipt-production.ts:1282: 読み取り照合
- CASE|tests/task-assignment/route.test.ts|26|残す|認証済みSessionと認可済みProjectをPOSTの変更操作へ渡す。クライアント値を主体として使う回帰は他人への割当やProject境界違反につながる|src/app/api/projects/[projectId]/tasks/[taskId]/assignment/route-implementation.ts:47、src/app/api/projects/[projectId]/tasks/[taskId]/assignment/route-implementation.ts:59: 読み取り照合
- CASE|tests/task-assignment/route.test.ts|33|残す|CSRF欠落、未認証、不正な入力やactor上書き時に変更操作が呼ばれない。欠落すると権限外の割当変更につながる|src/app/api/projects/[projectId]/tasks/[taskId]/assignment/route-implementation.ts:28、src/app/api/projects/[projectId]/tasks/[taskId]/assignment/route-implementation.ts:43: 読み取り照合
- CASE|tests/task-assignment/route.test.ts|43|削除可|開始済みTaskの変更拒否を409と安定したコードで返す。同じPOSTの同じコード・本文を50行の表駆動ケースが検証する|tests/task-assignment/route.test.ts:50、src/app/api/projects/[projectId]/tasks/[taskId]/assignment/route-implementation.ts:22: 読み取り照合
- CASE|tests/task-assignment/route.test.ts|50|残す|割当拒否コードのHTTP変換と予期しない例外の非公開化を確認する。誤るとクライアントが状態を誤認するか内部情報が漏れる|src/app/api/projects/[projectId]/tasks/[taskId]/assignment/route-implementation.ts:15、src/app/api/projects/[projectId]/tasks/[taskId]/assignment/route-implementation.ts:61: 読み取り照合
- CASE|tests/unit/awop-06-01-eligibility-input-predicate.test.ts|235|残す|全条件が一致する入力で受領者・Runner・Versionを返し、結果とVersionを固定する。失敗すると正当な受領が阻止されるか後続の選択情報が変わり得る|src/control-server/task-assignment/eligibility-input-predicate.ts:340、src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:295: 読み取り照合
- CASE|tests/unit/awop-06-01-eligibility-input-predicate.test.ts|247|残す|受領条件の欠落や古いVersionを個別に拒否する。条件が抜けると未認可受領、競合実行またはRunner枠超過につながる|tests/unit/awop-06-01-eligibility-input-predicate.test.ts:182、src/control-server/task-assignment/eligibility-input-predicate.ts:324、requirements/06-task-assignment.md:39: 読み取り照合
- CASE|tests/unit/awop-06-01-eligibility-input-predicate.test.ts|260|削除可|Permissionが有効でもViewerを拒否する。同じ入力条件と拒否結果を247行の表駆動ケースが検証する|tests/unit/awop-06-01-eligibility-input-predicate.test.ts:182、tests/unit/awop-06-01-eligibility-input-predicate.test.ts:247、requirements/06-task-assignment.md:47: 読み取り照合
- CASE|tests/unit/awop-06-01-eligibility-input-predicate.test.ts|270|削除可|物理枠が空いていてもOwnerの並行実行上限が満杯なら拒否する。同じcapacity・inUseを247行の表駆動ケースが検証する|tests/unit/awop-06-01-eligibility-input-predicate.test.ts:210、tests/unit/awop-06-01-eligibility-input-predicate.test.ts:247、src/control-server/task-assignment/eligibility-input-predicate.ts:316: 読み取り照合
- CASE|tests/unit/awop-06-01-eligibility-input-predicate.test.ts|282|削除可|停止中Runnerで後段のbinding getterを読まないことだけを検証する。通常の投影値で停止中Runnerが拒否されることは247行で確認され、getterを持つ入力の製品経路は確認できない|tests/unit/awop-06-01-eligibility-input-predicate.test.ts:205、tests/unit/awop-06-01-eligibility-input-predicate.test.ts:247、src/control-server/task-assignment/eligibility-input-predicate.ts:309: 読み取り照合
- CASE|tests/unit/awop-06-01-eligibility-input-predicate.test.ts|299|残す|同じ受領入力で判定が変わらず入力を変更しないことを確認する。判定が入力を変更すると後続の受領判断に影響する|src/control-server/task-assignment/eligibility-input-predicate.ts:340、src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:346: 読み取り照合
- CASE|tests/unit/awop-06-01-eligibility-reasons-contract.test.ts|240|削除可|正常入力に理由がないことは統合テスト381行がC0結果と空の理由を確認する。固定状態のassertionは正常時の理由表示そのものの代替条件ではない|tests/integration/awop-06-01-eligibility/eligibility.test.ts:381、src/control-server/task-assignment/eligibility-reasons-contract.ts:487: 読み取り照合。381行の削除可判断とは同時に適用できず、いずれかを保持する必要がある
- CASE|tests/unit/awop-06-01-eligibility-reasons-contract.test.ts|250|残す|条件ごとの拒否理由、解除条件、複数の対処手順を検証する。理由が欠けると受領できない利用者が解除方法を判断できない|src/control-server/task-assignment/eligibility-reasons-contract.ts:143、requirements/06-task-assignment.md:29: 読み取り照合
- CASE|tests/unit/awop-06-01-eligibility-reasons-contract.test.ts|266|削除可|Membership失効、Permission無効、ViewerにはProject Adminを案内する。同じ3条件と担当者を統合テストの表駆動ケースが検証する|tests/integration/awop-06-01-eligibility/eligibility.test.ts:275、tests/integration/awop-06-01-eligibility/eligibility.test.ts:401、src/control-server/task-assignment/eligibility-reasons-contract.ts:201: 読み取り照合
- CASE|tests/unit/awop-06-01-eligibility-reasons-contract.test.ts|284|削除可|Runner Ownerの実行制限が無効な場合の拒否と担当者は、統合テストで同じ条件とRUNNER_OWNERを確認する|tests/integration/awop-06-01-eligibility/eligibility.test.ts:339、tests/integration/awop-06-01-eligibility/eligibility.test.ts:401、src/control-server/task-assignment/eligibility-reasons-contract.ts:421: 読み取り照合
- CASE|tests/unit/awop-06-01-eligibility-reasons-contract.test.ts|298|残す|競合で受領不可の場合に競合理由コードと担当者を保つ。欠けると競合解消先への案内が失われる|src/control-server/task-assignment/eligibility-reasons-contract.ts:459、src/control-server/task-assignment/task-group/child-task-receipt-transaction.ts:381: 読み取り照合
- CASE|tests/unit/awop-06-01-eligibility-reasons-contract.test.ts|318|残す|各Versionを一つずつ古くした場合に受領を拒否し、対応するフィールドを返す。Mapだけの代表例では全フィールドの取違えを検出できない|src/control-server/task-assignment/eligibility-input-predicate.ts:204、src/control-server/task-assignment/eligibility-reasons-contract.ts:120、tests/integration/awop-06-03-overlap-fault-concurrency.test.ts:319: 読み取り照合
- CASE|tests/unit/awop-06-01-eligibility-reasons-contract.test.ts|334|残す|Task Groupが存在しないときnull Versionを許可し、非nullの古いVersionは拒否する。誤るとGroupなしTaskの受領が止まるか古い状態が通る|src/control-server/task-assignment/eligibility-input-predicate.ts:222、src/control-server/task-assignment/eligibility-input-predicate.ts:271: 読み取り照合
- CASE|tests/unit/awop-06-01-eligibility-reasons-contract.test.ts|351|残す|複数のVersionが同時に古い場合に全フィールドを安定した順序で報告する。318行は各フィールドを一つずつ変更するため複数理由の欠落を検出しない|tests/unit/awop-06-01-eligibility-reasons-contract.test.ts:318、src/control-server/task-assignment/eligibility-reasons-contract.ts:120: 読み取り照合

## Findings

- 報告（未検証）: 正常なC1結果を確認する eligibility.test.ts:381 と eligibility-reasons-contract.test.ts:240 は相互に代替となるため、両方を同時に削除できない。どちらか一方を保持すること。
- 報告（未検証）: queue-ordering.test.ts:393 は既存行がある状態で両投入が拒否されることを検証しており、テスト名にある連番欠落の不存在を直接assertしていない。
- 報告（未検証）: DBテストの判断はソース照合に基づく。専用DBを準備・操作していないため実行結果はない。

## Follow-up

- runner-binding.test.ts:488 の削除判断には、Web・CLIなどの呼出元でbinding参照がawait中に変更される可能性の確認が必要。
- eligibility.test.ts:431 の削除判断には、C1正常入力の再評価と入力不変を同時に検証する代替の確認が必要。
- eligibility.test.ts:381 と eligibility-reasons-contract.test.ts:240 は、一方を保持する前提で削除対象を選択する。
