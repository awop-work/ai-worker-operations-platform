# test-case-audit2-cp-conflict-detection-physical-and-semantic-1-part-a 実行Summary

- Task: test-case-audit2-cp-conflict-detection-physical-and-semantic-1-part-a
- Worker: slot-1
- Attempt: de526de3-b932-4543-ad65-2a76afd354cb
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:16:46.469Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の22宣言を静的に照合した。21件は残し、1件は既存の近接ケースで同じ欠損経路を観測できるため削除可能と判断した。テストや実DBは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/integration/awop-07-01-conflict-input-scope.test.ts|501|残す|同一ProjectのTask、Map Node、Evidenceの関係を含む入力が読めないと正当な競合判定を作れない。snapshot-readの正常系は同じEvidenceとImpactの結合を確認しない|src/control-server/conflict/conflict-snapshot.ts:481、:590、:671; tests/integration/awop-07-01-conflict-snapshot-read.test.ts:337: 静的照合
- CASE|tests/integration/awop-07-01-conflict-input-scope.test.ts|519|残す|別Projectに実在するTaskを指定した際、Project複合キーで見つからないことを実DBで確認する。境界が壊れると他ProjectのTaskが判定に混入する|src/control-server/conflict/conflict-snapshot.ts:325; spec/requirements/07-conflict-and-gates.md:122: 静的照合
- CASE|tests/integration/awop-07-01-conflict-input-scope.test.ts|532|残す|実DBのMap Version NodeがRETIREDになった場合に入力作成を拒否する。古いNodeを使うと競合判定の対象を誤る。unitの代替はDB応答を模擬している|src/control-server/conflict/conflict-snapshot.ts:464、:486; tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts:427: 静的照合
- CASE|tests/integration/awop-07-01-conflict-snapshot-read.test.ts|337|残す|契約、Repositoryの基準Commit、Map、Queue、Claim、ReservationのDB値がSnapshotへ揃わないと判定や鮮度確認を誤る。501の正常系とは観測する入力が異なる|src/control-server/conflict/conflict-snapshot.ts:333、:596、:671; tests/integration/awop-07-01-conflict-input-scope.test.ts:501: 静的照合
- CASE|tests/integration/awop-07-01-conflict-snapshot-read.test.ts|357|残す|BASELINEとPLANNEDが共存する際に前者を未統合Impactとして取り込むと余計な競合を生む|src/control-server/conflict/conflict-snapshot.ts:344; spec/requirements/08-maps.md:98: 静的照合
- CASE|tests/integration/awop-07-01-conflict-snapshot-read.test.ts|401|削除可|存在しないTaskの拒否は同じProject複合キーの検索結果nullを通る。519は別Projectに実在するTaskで同じ公開readerと同じエラーを実DBで確認し、unitも欠損Taskを両readerで確認する|src/control-server/conflict/conflict-snapshot.ts:325、:733; tests/integration/awop-07-01-conflict-input-scope.test.ts:519; tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts:427: 静的照合
- CASE|tests/integration/awop-07-01-conflict-snapshot-read.test.ts|411|残す|呼出元Transaction内で必須Taskが欠落すると先行Project更新もrollbackされることを実DBで確認する。単独readerの拒否だけでは原子性を観測できない|src/control-server/conflict/conflict-snapshot.ts:750; tests/integration/awop-07-01-conflict-snapshot-read.test.ts:401: 静的照合
- CASE|tests/integration/awop-07-01-conflict-snapshot-read.test.ts|425|残す|Repository revisionだけが変化した場合、比較結果がREPOSITORY参照の変更を示さないと古い判定の再確認対象を識別できない。446と477は参照が変わらないhash変更を扱う|src/control-server/conflict/conflict-snapshot.ts:247、:700; tests/integration/awop-07-01-conflict-snapshot-read.test.ts:446: 静的照合
- CASE|tests/integration/awop-07-01-conflict-snapshot-read.test.ts|446|残す|TaskRepositoryのbase commit変更はRepository revisionを伴わないため、入力hashに反映されないと異なる基準の古い判定を適用し得る|src/control-server/conflict/conflict-snapshot.ts:339、:601、:695; src/control-server/conflict/conflict-decision-application.ts:1105: 静的照合
- CASE|tests/integration/awop-07-01-conflict-snapshot-read.test.ts|477|残す|TaskRepositoryのPath scope変更は参照revisionを変えず、hashに反映されなければ変更範囲の古い判定を再利用し得る。446は基準Commitを変更する別経路|src/control-server/conflict/conflict-snapshot.ts:339、:637、:695; tests/integration/awop-07-01-conflict-snapshot-read.test.ts:446: 静的照合
- CASE|tests/integration/awop-07-02-conflict-snapshot-reservation-scope.test.ts|433|残す|他Taskの保持ReservationのRepositoryを参照として維持しつつ物理対象に広げない。混同すると無関係Pathで偽の物理競合が生じ、参照を落とすと変更検知を失う|src/control-server/conflict/conflict-snapshot.ts:424、:664、:700; tests/integration/awop-07-02-conflict-snapshot-reservation-scope.test.ts:458、:511: 静的照合
- CASE|tests/integration/awop-07-02-conflict-snapshot-task-scope.test.ts|371|残す|同一Projectの別Task CのImpact、Map、EvidenceがA/Bの入力へ混入すると、独立したPathでも物理・意味判定を誤る。ReservationのRepository境界を扱う433とは対象が異なる|src/control-server/conflict/conflict-snapshot.ts:344、:411、:610; tests/integration/awop-07-02-conflict-snapshot-task-scope.test.ts:395、:429; spec/requirements/07-conflict-and-gates.md:172: 静的照合
- CASE|tests/integration/awop-07-03-conflict-decision-apply.test.ts|164|残す|初回受領でReservationがまだない場合に再確認を許可し、同じTransactionで取得できることを実DBで確認する。必須と誤認すれば初回受領できない|src/control-server/conflict/conflict-decision-application.ts:1022; spec/requirements/06-task-assignment.md:39; tests/unit/awop-07-03-conflict-decision-application.test.ts:296: 静的照合
- CASE|tests/integration/awop-07-03-conflict-decision-apply.test.ts|244|残す|保存済みCONFIRMED_CONFLICTを呼出側のNO_CONFLICTで偽装しても拒否されることを実DBで確認する。信用境界が壊れると競合中Taskを受領できる|src/control-server/conflict/conflict-decision-application.ts:1207; tests/unit/awop-07-03-conflict-decision-application.test.ts:367; spec/requirements/07-conflict-and-gates.md:124: 静的照合
- CASE|tests/integration/awop-07-03-conflict-decision-apply.test.ts|294|残す|Snapshotが一致しても復元前の保存Decisionを初回受領と再開の両方で拒否する。復元世代を呼出値で上書きできると旧判定で実行し得る|src/control-server/conflict/conflict-decision-application.ts:1208、:1255; spec/requirements/12-acceptance-scenarios.md:225: 静的照合
- CASE|tests/integration/awop-07-03-conflict-decision-apply.test.ts|368|残す|Decision保存後に保持Reservationのrevisionが変わると再読込して再判定を要求する。変更を見逃すと古い排他状態で再開し得る|src/control-server/conflict/conflict-decision-application.ts:1105、:1219; spec/requirements/07-conflict-and-gates.md:178; tests/unit/awop-07-03-conflict-decision-application.test.ts:457: 静的照合
- CASE|tests/integration/awop-07-03-conflict-decision-apply.test.ts|397|残す|Reservationが解放済みならrevision変更による一般的なstale判定だけでなく、再開に必要なReservation不足として拒否する。368は保持状態でのrevision変更を扱う|src/control-server/conflict/conflict-decision-application.ts:1009、:1105、:1116; tests/integration/awop-07-03-conflict-decision-apply.test.ts:368: 静的照合
- CASE|tests/integration/awop-07-03-conflict-decision-apply.test.ts|442|残す|再確認後から適用Mutationまでの間に別接続のReservation解放を待機させる。ロックがなければ再開と解放が競合する。Map更新の競合テストは別テーブルのロックを扱う|src/control-server/conflict/conflict-decision-application.ts:942、:961; tests/integration/awop-07-05-c1-conflict-reevaluation-races.test.ts:313: 静的照合
- CASE|tests/integration/awop-07-03-conflict-decision-persistence.test.ts|178|残す|DecisionとSnapshotの保存後、Project単位のread、Snapshot検索、listで結果を取得できなければ後続の再確認や参照が壊れる。apply側の保存利用だけでは全読取経路を観測しない|src/control-server/persistence/conflict-decision-repository.ts:350、:395、:416、:429、:463; src/control-server/conflict/conflict-decision-application.ts:1208: 静的照合
- CASE|tests/integration/awop-07-03-conflict-decision-persistence.test.ts|192|残す|同一Snapshotの二重保存を拒否し、別Projectから既存IDを読んでも欠損と同じnullを返す。重複や越境情報露出の防止を実DBで確認する|src/control-server/persistence/conflict-decision-repository.ts:395、:416、:435; spec/requirements/07-conflict-and-gates.md:122: 静的照合
- CASE|tests/integration/awop-07-03-conflict-decision-persistence.test.ts|209|残す|古いRestore GenerationでDecisionを保存しようとした場合、拒否に加えて行が残らないことを確認する。applyの294は保存済み旧Decisionの利用拒否であり書込時のfenceとは異なる|src/control-server/persistence/conflict-decision-repository.ts:366; tests/integration/awop-07-03-conflict-decision-apply.test.ts:294: 静的照合
- CASE|tests/integration/awop-07-03-conflict-decision-persistence.test.ts|234|残す|不正なSnapshot入力の保存失敗時に呼出元Transactionの先行更新とDecision作成が両方残らないことを確認する。Snapshot読取失敗のrollbackとは別の保存経路|src/control-server/persistence/conflict-decision-repository.ts:379、:484; tests/integration/awop-07-01-conflict-snapshot-read.test.ts:411: 静的照合

## Findings

- 報告（未検証）: 判定は指定コミットのソース、対象テスト、近接テスト、要件の静的照合に基づく。統合テストは専用DBの準備・操作が許可されていないため実行していない。
- 報告（未検証）: 削除可能とした401は、別Projectに実在するTaskを使う519と欠損を模擬するunitテストが維持されることを前提とする。

## Follow-up

- なし
