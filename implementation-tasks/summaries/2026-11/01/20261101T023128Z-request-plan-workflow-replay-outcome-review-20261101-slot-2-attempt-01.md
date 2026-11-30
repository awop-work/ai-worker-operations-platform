# request-plan-workflow-replay-outcome-review-20261101 実行Summary

- Task: request-plan-workflow-replay-outcome-review-20261101
- Worker: slot-2
- Attempt: d2ddac39-96fd-4d19-b5c0-beabadc50960
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T02:31:28.591Z

## 実行結果

Workflow経路では、保存済みPlanの再送成功時の返却値がCREATEDからREPLAYへ変わった。また、従来のTaskPlanRepositoryPortを実装していてもcreateWithReplayがなければ、初回作成を含むworkflow経路がUNAVAILABLEになる。重複保存の防止自体には、この返却値の変更も新メソッドも必要ない。要件にはTask Plan再送時のCREATED／REPLAYの指定は見つからなかったため、挙動維持の依頼に照らし、保存層の安全検査を残して従来の返却契約へ戻すことを提案する。

## 変更Path

- なし

## 検証

- 対象ソース・snapshotのdiff、参照検索、SHA-256確認: 読み取りのみ実施。テスト、DB、ネットワーク、実装は契約に従い未実行。

## Findings

- 報告（未検証）: 【観察】snapshotのsrc/control-server/request/request-plan-control.ts:1852-1903では、restoreGenerationがあるworkflow経路はrepository.createを呼び、その成功値を常にCREATEDとして返す。保存層は既存Planを検出すると、内容と依存関係を確認し、admissionへreplayed: trueを渡して既存Planを返していた（snapshotのsrc/control-server/persistence/task-plan-repository-storage.ts:979-995）。したがって、返却ラベルがCREATEDでも重複作成を意味しない。
- 報告（未検証）: 【観察】現行のsrc/control-server/request/request-plan-control.ts:1973-2006はcreateWithReplayのreplayedをREPLAY／CREATEDへ変換する。TASK_CONTRACT_APPROVALの結果適用では同ファイル:2656-2658、2735-2739がそのPlan結果を返すため、既存Planの再送が保存層で受理される場合に呼び出し元から見える結果が変化する。結果受領の別経路である同ファイル:2741-2773は従来どおり既存PlanをREPLAYとして返す。
- 報告（未検証）: 【観察】現行のsrc/control-server/persistence/task-plan-repository-contract.ts:45ではcreateWithReplayはoptionalだが、request-plan-control.ts:1975-1977はworkflowSourceがあると必須として扱う。従来のportを満たす実装でもこのメソッドがなければ、既存Planの有無にかかわらずUNAVAILABLEになる。実Prisma実装は通常版・transaction-bound版とも同じfactoryから提供される（task-plan-repository.ts:343-372、request-production-composition.ts:554-556）。一方、tests/unit/awop-09-21-c2-request-plan-control.test.ts:603-629には新メソッドなしでも型を満たすrepositoryがあるが、同テストの呼び出しにはrestoreGenerationがないためworkflow可用性を検証していない。
- 報告（未検証）: 【観察】現行storageのtask-plan-repository-storage.ts:943-970、971-1097はtransaction内で承認済みContract・scopeと既存Plan・Task・依存関係を確認し、replayed admissionの後に既存Planを返す。createWithReplayは同じperformCreateを呼び、成功した再送分岐の通知を返却ラベルに変換している（task-plan-repository.ts:193-235）。既存の冪等な保存・admissionを行うために通知の公開は不要である。
- 報告（未検証）: 【要件】requirements/10-deployment-and-quality.md:112は再送による状態変更の重複防止を要求し、requirements/03-request-contract.md:96は現在のMembership、本人、Contract範囲、状態・Version・競合の確認を要求する。確認したrequirementsにはTask Plan workflow再送時のCREATED／REPLAYラベル指定は見つからず、REPLAYへの変更を要求する根拠は確認できない。
- 報告（未検証）: 【テスト】tests/integration/awop-04-03-r9-task-plan-proposal-graph.test.ts:324-351はrepository.createの再送で既存Plan IDとadmissionのreplayed: trueを確認し、同:358-366はID不一致と依存関係変更の競合を確認する。tests/integration/awop-09-21-c2/request-plan-control.test.ts:492-532、619-652はrestoreGenerationのない経路で同一／異なるグラフの競合や再送結果を検証する。workflow経路のcreateInitialTaskPlanについて、保存層での再送成功後の返却ラベルや、createWithReplay不在時の動作を直接保証するassertionは確認できなかった。
- 報告（未検証）: 【提案】workflow経路は従来どおりtransaction-bound repository.createへworkflowSourceを渡し、成功時はCREATEDを返す。保存層の既存Plan・依存関係確認、admission、認可・世代検査、transaction境界は維持する。createWithReplayと通知callbackは、他の利用がないことを対象範囲で再確認したうえで整理できる。既存テストを優先して、workflow再送で保存とadmissionが一度の論理操作として扱われること、従来のportで初回作成可能なこと、返却値の維持を検証する。
- 報告（未検証）: 【比較識別子】SHA-256: 現行request-plan-control.ts=057006f1be4c7400c05d4edb9787d74a249621d7d5a7d6ee0ffbab94aee2a32a、snapshot=74644b3998627c862549f3b6f901b8e1c58762adc2e1933ac25e1c92caec2f9b。現行task-plan-repository.ts=89bdc322fbf5fc87328baa9d58cce1cc4d7c67043fc77f7f3bab4a2155f29225、snapshot=a8e7a2694973423e7339dba828c514951de2f4d4937859e8105aa575ce99312c。現行task-plan-repository-storage.ts=bdc6fde8a04efcbb8e867d8c98ae523fc0fe807f0fddaf3c91d652bd85da374c、snapshot=c8a49ade15383a581d6ea8be5bb12563e18fee9e4a7ad31c90eefe5c1dbda090。現行task-plan-repository-contract.ts=a3f6bbbf6356d7da588f09d7967af29400a686e8d724b934692cdf4375213519、snapshot=a95f0912634402da36592c0cd5232a447bbb0aa9d1c521853b5bbd697ba46945。

## Follow-up

- なし
