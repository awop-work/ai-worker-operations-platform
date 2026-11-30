# test-case-audit2-cp-immediate-deletion-16 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-16
- Worker: slot-2
- Attempt: 148b6c62-d6f9-401a-8236-87dc89e6533b
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:38:30.695Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定28宣言を静的に照合し、削除可17件、残す11件と判定した。旧台帳の移設条件は、現行の実行経路に接続されていない補助関数の観測については削除条件としなかった。ファイル変更、テスト実行、DB操作、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 対象コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f と一致。
- 静的照合: 旧台帳、対象テスト本体、呼出元、近接テスト、CI入口を確認。テスト実行は依頼範囲外。以下のCASE参照は特記のない限り control-plane 相対パス。
- CASE|tests/unit/awop-07-03-conflict-decision.test.ts|304|残す|正常なDecisionとSnapshotのRepository作成結果を通常PRで確認する。実DB代替は同じ観測を持つが通常PRでは実行されない。|src/control-server/persistence/conflict-decision-repository.ts:350; tests/integration/awop-07-03-conflict-decision-persistence.test.ts:178; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-07-03-conflict-decision.test.ts|351|残す|別Projectと不存在をともにnullにする観測が通常PRから消えると、越境読取や存在情報露出を見逃す。実DB代替は通常PRで実行されない。|src/control-server/persistence/conflict-decision-repository.ts:416; tests/integration/awop-07-03-conflict-decision-persistence.test.ts:192; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-07-03-conflict-decision.test.ts|631|残す|古いRestore Generationの拒否と書込ゼロを通常PRで確認する。DB代替は同条件を検査するが通常PRでは実行されない。|src/control-server/persistence/conflict-decision-repository.ts:366; tests/integration/awop-07-03-conflict-decision-persistence.test.ts:209; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-07-03-conflict-decision.test.ts|676|削除可|古い世代の拒否と無書込は631が残り、DBの不正Snapshotは別ケースが拒否とrollbackを確認する。複数不正の内部優先順と人工的なgetter例外は現行製品入力に固有の追加観測ではない。631は今回の候補だが残す判定。|tests/unit/awop-07-03-conflict-decision.test.ts:631,704; tests/integration/awop-07-03-conflict-decision-persistence.test.ts:234; src/control-server/persistence/conflict-decision-repository.ts:340: 静的照合
- CASE|tests/unit/awop-07-03-conflict-eligibility-contract.test.ts|459|削除可|同じCONFIRMED_CONFLICTの非受領、BLOCKED、理由とメタデータは353が通常入口で検査する。追加のrequiresReevaluation=falseは現行の受領経路で参照されず、製品上の追加観測がない。|tests/unit/awop-07-03-conflict-eligibility-contract.test.ts:353; src/control-server/conflict/conflict-eligibility-contract.ts:105; src/control-server/task-assignment/cli-task-receipt-production.ts:1040: 静的照合
- CASE|tests/unit/awop-07-05-c0-fifo-waiting-rules.test.ts|73|削除可|時刻・同時刻順を調べるcompareQueueOrderは未接続のevaluateQueue内でのみ使われ、実Queue受領の順序を検査しない。|src/control-server/task-assignment/queue/queue-ordering.ts:154,167,637; src/control-server/task-assignment/queue/queue-repository.ts:1517; src/control-server/task-assignment/cli-task-receipt-production.ts:966: 静的照合
- CASE|tests/unit/awop-07-05-c0-fifo-waiting-rules.test.ts|147|削除可|2件の先行書込と後続のfrontierは未接続evaluateQueueの合成結果で、現行受領の競合表示や待機を観測しない。|tests/unit/awop-07-05-c0-fifo-waiting-rules.test.ts:147; src/control-server/task-assignment/queue/queue-ordering.ts:637; src/control-server/task-assignment/cli-task-receipt-production.ts:966: 静的照合
- CASE|tests/unit/awop-07-05-c0-fifo-waiting-rules.test.ts|185|削除可|完了済み先行Taskと注入済み競合を未接続evaluateQueueに渡しており、現行の競合判定や受領拒否は検査しない。|tests/unit/awop-07-05-c0-fifo-waiting-rules.test.ts:185; src/control-server/task-assignment/queue/queue-ordering.ts:637; src/control-server/task-assignment/cli-task-receipt-production.ts:1031: 静的照合
- CASE|tests/unit/awop-07-05-c0-fifo-waiting-rules.test.ts|219|削除可|手動保留・Queue投入前ブロックと時刻保持は未接続evaluateQueueの合成projectionのみの観測である。|tests/unit/awop-07-05-c0-fifo-waiting-rules.test.ts:219; src/control-server/task-assignment/queue/queue-ordering.ts:637; src/control-server/task-assignment/cli-task-receipt-production.ts:966: 静的照合
- CASE|tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts|302|残す|HUMAN_GATE待機からDecision IDなしで再開すると更新ゼロで拒否する。235はCONFLICT待機だけで、待機理由ごとの故障を同条件で検査しない。|tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts:235,302; src/control-server/task-assignment/task-state-repository.ts:1054: 静的照合
- CASE|tests/unit/awop-07-06-c1-review-runner-offline-recovery.test.ts|116|削除可|Claim前後の選択はselectConflictReviewRunnerを直接呼ぶが、現行srcにその呼出元がない。製品のRunner選択の故障はこの宣言では検出できない。|tests/unit/awop-07-06-c1-review-runner-offline-recovery.test.ts:116; src/control-server/conflict/conflict-review-runner-recovery.ts:315; src/control-server/task-assignment/cli-task-receipt-production.ts:1282: 静的照合
- CASE|tests/unit/awop-07-06-c1-review-runner-offline-recovery.test.ts|142|削除可|Owner不在時の拒否は未接続selectorへの直接入力の観測であり、現行のRunner選択・待機経路には効かない。|tests/unit/awop-07-06-c1-review-runner-offline-recovery.test.ts:142; src/control-server/conflict/conflict-review-runner-recovery.ts:315: 静的照合
- CASE|tests/unit/awop-07-06-c1-review-runner-offline-recovery.test.ts|156|削除可|再接続Sessionへの結合は未接続recovery helper同士の戻り値であり、現行のExecution再開を観測しない。|tests/unit/awop-07-06-c1-review-runner-offline-recovery.test.ts:156; src/control-server/conflict/conflict-review-runner-recovery.ts:345,445: 静的照合
- CASE|tests/unit/awop-07-06-c1-review-runner-offline-recovery.test.ts|208|削除可|古いContract・Map・Executionと重複結果を未接続のapplicability helperに直接渡しており、現行Decision受付の拒否を検査しない。|tests/unit/awop-07-06-c1-review-runner-offline-recovery.test.ts:208; src/control-server/conflict/conflict-review-runner-recovery.ts:479,514: 静的照合
- CASE|tests/unit/awop-07-07-c0-human-gate-domain.test.ts|32|削除可|APPROVED・REJECTEDへの変換を行うapplyHumanGateDecisionに現行srcの呼出元はなく、永続化の状態遷移は別実装である。|src/control-server/gate/human-gate-domain.ts:229; src/control-server/persistence/human-gate-decision-repository.ts:1263; tests/unit/awop-08-09-c0-map-change-approval.test.ts:613: 静的照合
- CASE|tests/unit/awop-07-07-c0-human-gate-domain.test.ts|37|削除可|RETURNのOPEN・履歴と条件付き入力拒否は未接続applyHumanGateDecisionの結果で、製品の保存判断には使われない。|src/control-server/gate/human-gate-domain.ts:229; src/control-server/persistence/human-gate-decision-repository.ts:979; tests/unit/awop-09-19-c4-gate-decision-contract.test.ts:64: 静的照合
- CASE|tests/unit/awop-07-07-c0-human-gate-domain.test.ts|50|削除可|同一Gateの担当変更と履歴は未接続applyHumanGateDecisionの出力のみを検査する。保存経路は別実装である。|src/control-server/gate/human-gate-domain.ts:285; src/control-server/persistence/human-gate-decision-repository.ts:960; tests/unit/awop-09-19-c4-gate-decision-contract.test.ts:111: 静的照合
- CASE|tests/unit/awop-07-07-c0-human-gate-domain.test.ts|58|削除可|無効選択・役割・旧担当・終了済みGateの拒否は未接続applyHumanGateDecisionに対するもので、実際の認可・保存の故障を検出しない。|src/control-server/gate/human-gate-domain.ts:229; src/control-server/gate/human-gate-authorization.ts:392; src/control-server/persistence/human-gate-decision-repository.ts:1242: 静的照合
- CASE|tests/unit/awop-07-07-c1-approver-resubmission.test.ts|135|削除可|実際に検査するのは内部selectorへの余分なaiWorkerId・supervisorIdの拒否であり、承認者として非人間を認可しないことではない。現行呼出元は定義済みフィールドを構成する。|src/control-server/gate/human-gate-approver.ts:153; src/control-server/gate/specification-conflict-gate.ts:27; src/control-server/workflow/scope-expansion-proposal.ts:267: 静的照合
- CASE|tests/unit/awop-07-07-c1-approver-resubmission.test.ts|154|削除可|同一担当・Evidence・OPENは未接続resubmitHumanGateの戻り値で、現行Repositoryによる再提出を観測しない。|src/control-server/gate/human-gate-resubmission.ts:170; src/control-server/persistence/human-gate-resubmission-repository.ts:398; tests/unit/awop-09-19-c4-gate-decision-contract.test.ts:93: 静的照合
- CASE|tests/unit/awop-07-07-c1-approver-resubmission.test.ts|193|削除可|再提出前の承認・却下拒否は未接続applyHumanGateDecisionで検査しており、現行Repositoryの別ガードには影響しない。|src/control-server/gate/human-gate-domain.ts:253; src/control-server/persistence/human-gate-decision-repository.ts:1246: 静的照合
- CASE|tests/unit/awop-07-07-c1-approver-resubmission.test.ts|217|削除可|未知のtaskCompletedフィールドが先に拒否されるため、不足EvidenceやTask完了後の製品Gate状態を観測しない。対象resubmitHumanGate自体にも現行srcの呼出元がない。|tests/unit/awop-07-07-c1-approver-resubmission.test.ts:217; src/control-server/gate/human-gate-resubmission.ts:160,170,184: 静的照合
- CASE|tests/unit/awop-07-07-c1-approver-resubmission.test.ts|240|削除可|4種類のコマンド生成と未承認時拒否は未接続createPostApprovalRecheckCommandsだけの観測で、製品の再確認実行・再開を検査しない。|src/control-server/gate/human-gate-resubmission.ts:217; tests/unit/awop-07-07-c1-approver-resubmission.test.ts:240; tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:429: 静的照合
- CASE|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts|78|残す|予期しない保存例外を公開結果で汎用エラーに変換し、内部詳細を漏らさない。89・100は今回の別候補で入力が異なり代替しない。|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:78,89,100; src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-state.ts:1031: 静的照合
- CASE|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts|89|残す|正規の親Task不存在エラーを汎用障害に潰さず、公開理由を返す。78・100は今回の別候補で正常な既知エラーの観測にはならない。|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:78,89,100; src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-state.ts:759: 静的照合
- CASE|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts|100|残す|同じコードを持つ模造例外を正規の拒否と誤認せず汎用障害にする。78・89は今回の別候補で、この入力と公開結果を検査しない。|tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:78,89,100; src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-state.ts:1031: 静的照合
- CASE|tests/unit/awop-07-11-c0-cancel-state-machine.test.ts|55|残す|正規入力エラーの識別と複製した例外の非識別を確認する。Repositoryはこの識別結果に基づき公開エラーへ変換するため、誤認すると異なる障害を入力エラーとして扱い得る。|src/control-server/task-assignment/cancel-state-machine.ts:66,71; src/control-server/task-assignment/task-state-repository.ts:695,1575: 静的照合
- CASE|tests/unit/awop-07-11-c0-cancel-state-machine.test.ts|133|削除可|DONEのCancelをRevert要求付きで拒否する同条件は、実Repositoryと実DBの681がエラーコードと状態・版の無変更を検査する。このDBテストはPRの必須critical gateに登録されている。|tests/integration/awop-07-11-c0-cancel-state-machine.test.ts:681; src/control-server/task-assignment/cancel-state-machine.ts:737; .github/workflows/ci.yml:42,91: 静的照合

## Findings

- 報告（未検証）: 削除可判定は指定宣言に限る。未接続helperのテストを削除しても、現在の製品経路の対応機能が十分に検証されていることを意味しない。
- 報告（未検証）: Decision永続化の実DB代替は同じ入力・観測を持つが、通常PRの実行入口が異なるため、304・351・631は残す。
- 報告（未検証）: CancelのDONE拒否は実DB代替がPRのcritical gateに含まれるため、通常PRでの観測を維持できる。

## Follow-up

- なし
