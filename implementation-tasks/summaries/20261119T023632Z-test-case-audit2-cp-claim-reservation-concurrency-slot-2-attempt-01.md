# test-case-audit2-cp-claim-reservation-concurrency 実行Summary

- Task: test-case-audit2-cp-claim-reservation-concurrency
- Worker: slot-2
- Attempt: 075e1994-fdad-4081-bf2d-bb95186ce028
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:36:32.613Z

## 実行結果

固定されたHEADを確認し、指定36宣言のうち1宣言を削除可と判断した。残る35宣言は、製品経路と近い代替テストの照合が不足しているため未判定とした。ファイル変更、DB起動、テスト実行、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f
- CASE|tests/integration/awop-06-02-claim-reservation-transaction.test.ts|296|未判定|DB制約の欠落により重複受領やReservation競合を許す可能性。制約の実動作を検証する代替との比較が不足|tests/integration/awop-06-02-claim-reservation-transaction.test.ts:301、requirements/07-conflict-and-gates.md:178: 未判定
- CASE|tests/integration/awop-06-02-claim-reservation-transaction.test.ts|309|未判定|受領成功時にTask、Queue、各受領レコードの一部が欠落すると実行状態が不整合になる。製品入口からの成功テストとの比較が不足|tests/integration/awop-06-02-claim-reservation-transaction.test.ts:315、src/control-server/task-assignment/web-self-task-receipt.ts:151: 未判定
- CASE|tests/integration/awop-06-02-claim-reservation-transaction.test.ts|340|未判定|再承認が先にProjectをロックした後、古い受領が成立すると承認境界を破る。caller-ownedと自前Transactionそれぞれの代替検証が不足|tests/integration/awop-06-02-claim-reservation-transaction.test.ts:352、tests/integration/awop-06-02-claim-reservation-transaction.test.ts:371: 未判定
- CASE|tests/integration/awop-06-02-claim-reservation-transaction.test.ts|409|未判定|caller-owned Transaction内で後段のExecution ID競合を捕捉した際、先行書込みが残る可能性。Savepoint処理と代替テストの比較が不足|tests/integration/awop-06-02-claim-reservation-transaction.test.ts:418、tests/integration/awop-06-02-claim-reservation-transaction.test.ts:426: 未判定
- CASE|tests/integration/awop-06-02-claim-reservation-transaction.test.ts|434|未判定|古いTask versionで受領が進むと部分状態や不正な状態遷移が生じる。競合発生時点と代替テストの比較が不足|tests/integration/awop-06-02-claim-reservation-transaction.test.ts:439、requirements/07-conflict-and-gates.md:178: 未判定
- CASE|tests/integration/awop-06-02-claim-reservation-transaction.test.ts|445|未判定|既存Active Claimとの競合時に二重Claimや部分受領が残る可能性。並行受領テストとの競合時点の比較が不足|tests/integration/awop-06-02-claim-reservation-transaction.test.ts:449、tests/integration/awop-06-03-same-task-concurrency.test.ts:668: 未判定
- CASE|tests/integration/awop-06-02-claim-reservation-transaction.test.ts|457|未判定|同一範囲のREAD同士を拒否すると実行可能なTaskが不要に待機する。現行の個別受領を通す代替テストの確認が不足|tests/integration/awop-06-02-claim-reservation-transaction.test.ts:461、requirements/12-acceptance-scenarios.md:189: 未判定
- CASE|tests/integration/awop-06-02-claim-reservation-transaction.test.ts|470|未判定|READまたはWRITEが既存で、もう一方にWRITEを含む競合を許すと同一範囲の作業が衝突する。3組合せを通る代替テストの確認が不足|tests/integration/awop-06-02-claim-reservation-transaction.test.ts:472、requirements/07-conflict-and-gates.md:178: 未判定
- CASE|tests/integration/awop-06-02-claim-reservation-transaction.test.ts|487|削除可|一時テーブルの作成後に例外を送出してPostgreSQLのrollbackを確認するだけで、受領コードも受領レコードも操作しない。受領書込みのrollbackは別途実製品関数を呼ぶ409行で検証している|tests/integration/awop-06-02-claim-reservation-transaction.test.ts:489、tests/integration/awop-06-02-claim-reservation-transaction.test.ts:419: 削除可
- CASE|tests/integration/awop-06-03-same-task-concurrency.test.ts|668|未判定|同じAssigneeの同時受領で二重受領や不完全な受領が残る可能性。製品入口経由の代替競合テストの照合が不足|tests/integration/awop-06-03-same-task-concurrency.test.ts:676、tests/integration/awop-06-03-same-task-concurrency.test.ts:690: 未判定
- CASE|tests/integration/awop-06-03-same-task-concurrency.test.ts|703|未判定|別ユーザーが明示AssigneeのTaskを受領できると認可境界を破る。現行個別受領の認可テストとの比較が不足|tests/integration/awop-06-03-same-task-concurrency.test.ts:710、requirements/12-acceptance-scenarios.md:257: 未判定
- CASE|tests/integration/awop-06-03-same-task-concurrency.test.ts|724|未判定|Assignee変更前後の二人が競合すると旧Assigneeが受領する可能性。変更と競合の時点を一致させた代替テストの確認が不足|tests/integration/awop-06-03-same-task-concurrency.test.ts:742、tests/integration/awop-06-03-same-task-concurrency.test.ts:765: 未判定
- CASE|tests/integration/awop-06-03-same-task-concurrency.test.ts|892|未判定|同一operation IDの再送で受領やoutboxが重複する可能性。応答消失後再送とのassertionと製品経路の比較が不足|tests/integration/awop-06-03-same-task-concurrency.test.ts:899、tests/integration/awop-06-03-same-task-concurrency.test.ts:1050: 未判定
- CASE|tests/integration/awop-06-03-same-task-concurrency.test.ts|1036|未判定|初回commit前の空preflight後に再送が競合する場合、同一payloadの再生または変更payloadの拒否を誤る可能性。個別受領経路と代替の照合が不足|tests/integration/awop-06-03-same-task-concurrency.test.ts:1020、tests/integration/awop-06-03-same-task-concurrency.test.ts:1035: 未判定
- CASE|tests/integration/awop-06-03-same-task-concurrency.test.ts|1050|未判定|commit後に応答が失われた再送で二重受領や誤った結果が返る可能性。892行との復旧対象と実製品入口の比較が不足|tests/integration/awop-06-03-same-task-concurrency.test.ts:1064、tests/integration/awop-06-03-same-task-concurrency.test.ts:1083: 未判定
- CASE|tests/integration/awop-06-03-same-task-concurrency.test.ts|1133|未判定|DB例外を誤分類すると再試行可能な競合を見逃すか、他の障害を競合として隠す可能性。製品の例外変換と代替テストの照合が不足|tests/integration/awop-06-03-same-task-concurrency.test.ts:1133、src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:363: 未判定
- CASE|tests/integration/awop-06-03-same-task-concurrency.test.ts|1170|未判定|並行受領の失敗側にLease、Reservation、Executionまたはoutboxが残る可能性。668行および後段失敗テストとの発生時点の比較が不足|tests/integration/awop-06-03-same-task-concurrency.test.ts:1170、tests/integration/awop-06-02-claim-reservation-transaction.test.ts:409: 未判定
- CASE|tests/integration/awop-06-03-same-task-concurrency.test.ts|1200|未判定|受領開始後のAssignee・Role変更を再確認しないと失効した権限で受領する可能性。724行との競合時点と結果の比較が不足|tests/integration/awop-06-03-same-task-concurrency.test.ts:1200、requirements/12-acceptance-scenarios.md:257: 未判定
- CASE|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts|787|未判定|旧Group受領で複数子Taskの永続Assigneeや受領が不整合になる可能性。現行個別受領への移行状況と通常動作する代替の確認が不足|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:794、src/control-server/task-assignment/web-self-task-receipt.ts:151: 未判定
- CASE|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts|897|未判定|旧Group受領でcallback上のAssigneeを信じ、DB上未割当の子を受領する可能性。現行個別受領で同条件を検証する代替の確認が不足|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:905、tests/integration/awop-06-03-same-task-concurrency.test.ts:703: 未判定
- CASE|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts|950|未判定|旧Group受領で担当不一致時に現在のDB Assigneeを誤って返す可能性。現行個別受領の応答と代替テストの照合が不足|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:959、tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:970: 未判定
- CASE|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts|989|未判定|旧Group受領で不正Project contextがRequesterや兄弟Taskの状態を漏らし、正常な兄弟の受領も阻害する可能性。公開到達性と現行代替の確認が不足|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:998、tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1014: 未判定
- CASE|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts|1065|未判定|旧Group受領で後の子のcommand ID競合が、成功済み兄弟の受領まで巻き戻すか失敗側の部分状態を残す可能性。現行個別受領での代替確認が不足|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1072、tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1089: 未判定
- CASE|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts|1129|未判定|旧Group受領で依存未完了の子を受領する、または正常な兄弟まで阻害する可能性。現行個別受領の依存判定と代替の確認が不足|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1145、tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1155: 未判定
- CASE|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts|1182|未判定|旧Groupの同時受領で子の受領が重複する可能性。個別受領の668行と旧Group固有の結果・通常到達性の比較が不足|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1207、tests/integration/awop-06-03-same-task-concurrency.test.ts:668: 未判定
- CASE|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts|1259|未判定|旧Groupの再送が空preflight後に不適格となった場合、先行commit済みの受領に収束しない可能性。現行個別受領1036行との再確認時点の比較が不足|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1275、tests/integration/awop-06-03-same-task-concurrency.test.ts:1036: 未判定
- CASE|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts|1346|未判定|旧Groupでcommit後にpayloadを変えて同一operationを再送すると既存受領を変更する可能性。個別受領の変更payload検証との経路・時点比較が不足|tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1355、tests/integration/awop-06-04-child-task-receipt-transaction.test.ts:1373: 未判定
- CASE|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts|78|未判定|予期しないストレージ障害の詳細が呼出元へ漏れる可能性。production compositionの到達経路と同等の代替検証の確認が不足|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:79、src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-production-composition.ts:433: 未判定
- CASE|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts|89|未判定|既知の親Task不在を汎用障害に変換すると呼出元が適切な理由を得られない。実際の例外生成経路と代替検証の確認が不足|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:90、tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:93: 未判定
- CASE|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts|100|未判定|偽造された既知codeを信頼すると任意の障害が既知の拒否として扱われる可能性。実際の例外境界と代替テストの比較が不足|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:101、tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:106: 未判定
- CASE|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts|113|未判定|Contract内の妥当な子提案が作成不能、または誤った担当・Worktreeへ結び付く可能性。永続化経路の成功テストとの照合が不足|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:114、src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-state.ts:1031: 未判定
- CASE|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts|127|未判定|子提案と汎用Worker提案の誤分類で別の処理経路に入る可能性。production routingを通る代替テストの照合が不足|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:128、src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-production-composition.ts:433: 未判定
- CASE|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts|151|未判定|Contract外の子提案を再承認なしに実行すると承認範囲を超える。production経路で同条件を検証する代替の確認が不足|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:152、requirements/07-conflict-and-gates.md:222: 未判定
- CASE|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts|169|未判定|Workerの直接作成要求を提案として受理するとSupervisorの判断を迂回する可能性。入力境界と代替テストの照合が不足|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:170、requirements/07-conflict-and-gates.md:220: 未判定
- CASE|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts|176|未判定|同一責務または親と同じWorktreeの子を許すと分割と作業分離の前提が崩れる可能性。要件とproduction側の代替検証の照合が不足|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:177、tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:186、requirements/07-conflict-and-gates.md:218: 未判定
- CASE|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts|197|未判定|サーバー所有の親責務やWorktree等が欠けたまま判断すると子の分離条件を検証できない。production入力生成と代替テストの照合が不足|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:198、tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:209: 未判定

## Findings

- 報告（未検証）: 観察: 487行のテストは製品関数を呼ばず、一時テーブルに対する例外時のrollbackだけを確認する。
- 報告（未検証）: 提案: 487行を削除してよい。受領処理のrollbackに対する残存テストを削除する判断は含まない。
- 報告（未検証）: 未解決: 旧Group受領の製品からの到達性と、現行の個別受領テストが通常動作して同じ故障を検出するかは未確認。

## Follow-up

- 未判定の35宣言について、指定スコープ内の製品入口からDB mutationまでと近い代替テストを、競合・失効の時点および巻戻し・復旧対象ごとに照合する。
