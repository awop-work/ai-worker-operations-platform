# test-case-audit2-cp-human-gate-scope-and-cancel-revert-1-small-1 実行Summary

- Task: test-case-audit2-cp-human-gate-scope-and-cancel-revert-1-small-1
- Worker: slot-1
- Attempt: e9127541-b223-4256-9215-a5745a3b914a
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:23:16.551Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定22宣言を静的に照合した。16宣言は残すと判断し、6宣言は製品経路または入力の到達可能性を確認できず未判定とした。ファイル変更、テスト実行、外部接続、DB操作は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f
- CASE|tests/integration/awop-07-07-c2-gate-auth-race.test.ts|289|残す|同一Gateへの同時判断で二重決定・二重監査が起こると履歴の一貫性が壊れる|tests/integration/awop-07-07-c2-gate-auth-race.test.ts:298、src/control-server/persistence/human-gate-decision-repository.ts:1088、src/control-server/persistence/human-gate-decision-repository.ts:1279: 静的照合
- CASE|tests/integration/awop-07-09-c1-scope-expansion-resume.test.ts|86|未判定|承認後の同一Runnerでの再開計画を確認するが、評価関数の製品側呼出しが見つからず現行経路への到達を確認できない|tests/integration/awop-07-09-c1-scope-expansion-resume.test.ts:86、src/control-server/workflow/scope-expansion-resume.ts:778、requirements/12-acceptance-scenarios.md:139: 静的照合。製品側の接続または当該モジュールの保守方針が必要
- CASE|tests/integration/awop-07-09-c1-scope-expansion-resume.test.ts|104|未判定|追加Reservation未取得・競合時に再開すれば重複作業が起こり得るが、評価関数の製品側呼出しが見つからない|tests/integration/awop-07-09-c1-scope-expansion-resume.test.ts:104、src/control-server/workflow/scope-expansion-resume.ts:778、requirements/07-conflict-and-gates.md:180: 静的照合。製品側の接続または当該モジュールの保守方針が必要
- CASE|tests/integration/awop-07-09-c1-scope-expansion-resume.test.ts|142|未判定|古いContract・Map・Conflictで再開すると再評価を迂回するが、評価関数の製品側呼出しが見つからない|tests/integration/awop-07-09-c1-scope-expansion-resume.test.ts:142、src/control-server/workflow/scope-expansion-resume.ts:778、requirements/07-conflict-and-gates.md:178: 静的照合。製品側の接続または当該モジュールの保守方針が必要
- CASE|tests/integration/awop-07-09-c1-scope-expansion-resume.test.ts|171|未判定|Runner Offline時の待機とProject影響時のAdminへのエスカレーションを確認するが、評価関数の製品側呼出しが見つからない|tests/integration/awop-07-09-c1-scope-expansion-resume.test.ts:171、src/control-server/workflow/scope-expansion-resume.ts:778、requirements/07-conflict-and-gates.md:166: 静的照合。製品側の接続または当該モジュールの保守方針が必要
- CASE|tests/integration/awop-07-09-c1-scope-expansion-resume.test.ts|194|未判定|停止Executionの識別子がない入力を拒否するが、製品側呼出しが見つからず、この欠落が現行入力として到達するか確認できない|tests/integration/awop-07-09-c1-scope-expansion-resume.test.ts:194、src/control-server/workflow/scope-expansion-resume.ts:855: 静的照合。呼出し側の入力契約と製品側の接続が必要
- CASE|tests/integration/awop-07-10-production/child-task-replan.test.ts|785|残す|子Task提案受理時に依存ID、親WAITING、Execution、Reservationの永続化が分断されると親子の実行順と占有が壊れる|tests/integration/awop-07-10-production/child-task-replan.test.ts:785、src/control-server/request/supervisor/worker-task-proposal/child-task-replan-lifecycle.ts:412: 静的照合
- CASE|tests/integration/awop-07-10-production/child-task-replan.test.ts|830|残す|親と子の重複範囲は受領しつつ無関係Taskの同範囲受領は拒否する必要があり、誤判定は進行停止または二重占有を招く|tests/integration/awop-07-10-production/child-task-replan.test.ts:830、requirements/07-conflict-and-gates.md:178: 静的照合
- CASE|tests/integration/awop-07-10-production/child-task-replan.test.ts|868|残す|独立範囲が残る親の再計画で親の範囲や実行状態を誤更新すると安全な作業まで停止する、または対象外範囲を継続する|tests/integration/awop-07-10-production/child-task-replan.test.ts:868、src/control-server/request/supervisor/worker-task-proposal/child-task-replan-lifecycle.ts:510: 静的照合
- CASE|tests/integration/awop-07-10-production/child-task-replan.test.ts|891|残す|呼出し側のContract・親情報を信頼すると現行承認外の子Taskを作成できる|tests/integration/awop-07-10-production/child-task-replan.test.ts:891、src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-composition.ts:379: 静的照合
- CASE|tests/integration/awop-07-10-production/child-task-replan.test.ts|910|残す|承認範囲外の提案をRequester承認前に実行したり、承認後の新ContractとPlanを結び付け損ねたりすると人の判断境界が壊れる|tests/integration/awop-07-10-production/child-task-replan.test.ts:910、src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-composition.ts:403、requirements/07-conflict-and-gates.md:94: 静的照合
- CASE|tests/integration/awop-07-10-production/child-task-replan.test.ts|958|残す|再承認作成中に予約状態が古くなった場合、部分的なRequest・Contract更新が残ると承認状態が不整合になる。注入は故障条件の再現に用いられ、rollback結果をDBで確認している|tests/integration/awop-07-10-production/child-task-replan.test.ts:958、src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-composition.ts:411: 静的照合
- CASE|tests/integration/awop-07-10-production/child-task-replan.test.ts|997|未判定|拒否済みApprovalが存在すると子Taskを作らないことを確認するが、テストは拒否行を直接挿入しており、現行の製品経路でその行が生成されるか確認できない|tests/integration/awop-07-10-production/child-task-replan.test.ts:997、tests/integration/awop-07-10-production/child-task-replan.test.ts:1010、src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-state.ts:472: 静的照合。拒否Approvalの生成経路または既存データとしての移行要件が必要
- CASE|tests/integration/awop-07-11-c0-cancel-state-machine.test.ts|319|残す|Cancelの監査追加時に直列化失敗が発生するとき、再試行漏れや部分commitはCancel状態と監査・履歴の不整合を招く|tests/integration/awop-07-11-c0-cancel-state-machine.test.ts:319、src/control-server/task-assignment/task-state-repository.ts:1536: 静的照合
- CASE|tests/integration/awop-07-11-c0-cancel-state-machine.test.ts|386|残す|受領済みTaskをCancelした後に旧ExecutionやClaim・Leaseが有効なままだと古い結果が反映される|tests/integration/awop-07-11-c0-cancel-state-machine.test.ts:386、tests/integration/awop-07-11-c0-cancel-state-machine.test.ts:480、requirements/07-conflict-and-gates.md:323: 静的照合
- CASE|tests/integration/awop-07-11-c0-cancel-state-machine.test.ts|523|残す|Cancel時に受理済みSafety workを無効化すると受理済み操作が失われる|tests/integration/awop-07-11-c0-cancel-state-machine.test.ts:523、requirements/12-acceptance-scenarios.md:297: 静的照合
- CASE|tests/integration/awop-07-11-c0-cancel-state-machine.test.ts|592|残す|失効済みMembershipや現在のAssigneeでない利用者を渡されたactorRoleだけで許可すると無権限Cancelが成立する|tests/integration/awop-07-11-c0-cancel-state-machine.test.ts:592、requirements/07-conflict-and-gates.md:354: 静的照合
- CASE|tests/integration/awop-07-11-c0-cancel-state-machine.test.ts|681|残す|DONE後のCancelを受け付けると別Revert Requestを要する境界を迂回する|tests/integration/awop-07-11-c0-cancel-state-machine.test.ts:681、requirements/07-conflict-and-gates.md:346: 静的照合
- CASE|tests/integration/awop-07-11-c1-cancel-diff-review.test.ts|316|残す|差異なしでのCancel完了時にReservationが解放されない、または証跡が変更されると占有や記録が不整合になる|tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:316、src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:106: 静的照合
- CASE|tests/integration/awop-07-11-c1-cancel-diff-review.test.ts|346|残す|差異またはGit外部操作のあるCancelでReviewを作らずReservationを解放すると未確認の変更を他Taskが上書きし得る|tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:346、requirements/12-acceptance-scenarios.md:241、src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:106: 静的照合
- CASE|tests/integration/awop-07-11-c1-cancel-diff-review.test.ts|371|残す|古いTask・Reservation versionや異なるProject contextでfinalizeすると他の更新やProject境界を破る|tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:371、src/control-server/persistence/cancel-review-repository.ts:398: 静的照合
- CASE|tests/integration/awop-07-11-c1-cancel-diff-review.test.ts|404|残す|Cancel Reviewで権限のない利用者が決定できる、または通常Workflowへ安全に戻せない状態でKEEP_CHANGESを受理すると判断境界が壊れる|tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:404、requirements/12-acceptance-scenarios.md:243、src/control-server/persistence/cancel-review-repository.ts:398: 静的照合

## Findings

- 報告（未検証）: scope-expansion-resumeの5宣言は仕様上の重要条件を扱う一方、確認したsrc内では評価関数の定義以外の参照を確認できなかった。これだけでは、未接続コードのテストを削除してよいか、将来の接続を待つ契約テストとして維持すべきか決められない。
- 報告（未検証）: 子Task再計画の拒否ケースはApprovalをSQLで直接作成している。製品の拒否操作または既存永続データから同じ状態へ到達する根拠を確認するまで、現行入力の回帰と断定できない。
- 報告（未検証）: 実DBテストは実行していないため、各テストの現在の実行結果やCIでの実行状況は確認していない。

## Follow-up

- scope-expansion-resume評価関数の製品接続予定または廃止方針と、停止Execution ID欠落が到達可能な入力かを確認する。
- Requester拒否Approvalの書込み経路または既存データの移行要件を確認し、997行の判定を確定する。
