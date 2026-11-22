# test-case-audit2-cp-task-state-and-workflow-proposals-2 実行Summary

- Task: test-case-audit2-cp-task-state-and-workflow-proposals-2
- Worker: slot-3
- Attempt: 55c1a89f-bbea-47f7-9e77-e712c0589242
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:05:14.570Z

## 実行結果

固定HEAD e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を確認し、指定33宣言を調査した。製品経路または代替テストの同等性を十分に確認できなかったケースは未判定とした。ファイル変更、テスト実行、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 対象の固定コミットと一致。
- CASE|tests/unit/awop-04-01-D1-transition-guard-history.test.ts|40|未判定|Task種別ごとの遷移を確認するが、他の遷移テストとの同等性が未照合|src/control-server/task-assignment/task-state-transition.ts:73; tests/unit/awop-04-01-D1-transition-guard-history.test.ts:40: 全遷移表と近接テストの入力・観測の比較が必要。
- CASE|tests/unit/awop-04-01-D1-transition-guard-history.test.ts|58|残す|古いTask Version・Execution、Runnerからの変更、不正遷移を受けると状態が不正更新され得る|src/control-server/task-assignment/task-state-transition.ts:266; tests/unit/awop-04-01-D1-transition-guard-history.test.ts:58: それぞれの拒否を直接観測する。
- CASE|tests/unit/awop-04-01-D1-transition-guard-history.test.ts|207|未判定|状態と工程の履歴が独立して増加することを確認するが、実DBテストとの同等性が未照合|tests/unit/awop-04-01-D1-transition-guard-history.test.ts:207; tests/integration/awop-04-01-D1-transition-guard-history.test.ts:156: 実DB側の履歴順序・失敗時の観測を比較する必要がある。
- CASE|tests/unit/awop-04-01-D1-transition-guard-history.test.ts|257|未判定|生のProject contextやRunner mutation sourceを受けると信頼境界を越える|tests/unit/awop-04-01-D1-transition-guard-history.test.ts:257; src/control-server/task-assignment/task-state-repository.ts:156: 別の境界テストで同じ入力と拒否を観測しているか未照合。
- CASE|tests/unit/awop-04-01-D1-transition-guard-history.test.ts|289|残す|WAITING後に旧Executionで再開したり、Conflict再確認なしで新Executionを進めると競合を見逃す|tests/unit/awop-04-01-D1-transition-guard-history.test.ts:289; src/control-server/task-assignment/task-state-repository.ts:1055; requirements/07-conflict-and-gates.md:108: このテストは再開成功ではなく、旧Executionと再確認不足の拒否後の状態を観測する。
- CASE|tests/unit/awop-04-01-D1-transition-guard-history.test.ts|389|残す|WAITING情報不足とDONE条件未達を分けて拒否しないと、解除条件が欠落するか未完了Taskが完了扱いになる|tests/unit/awop-04-01-D1-transition-guard-history.test.ts:389; src/control-server/task-assignment/task-state-repository.ts:993: 両方についてmutation前の拒否を観測する。
- CASE|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts|31|残す|Workerの直接起動がLease取得前に拒否されなければProposal経由の制約を迂回できる|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:31; src/control-server/workflow/worker-launch-gate.ts:674: Gate単体で副作用が発生しないことを確認する。
- CASE|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts|137|未判定|Worker要求のProposal変換と重複排除が壊れると二重処理が起こり得る|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:137; tests/unit/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts:191: Production ingress側と変換された入力・重複条件の同等性を比較する必要がある。
- CASE|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts|180|残す|古いTask VersionのProposalをGateへ進めると現行状態に基づかない処理が起こり得る|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:180; src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-integration.ts:149: Gate呼び出し前の拒否を観測する。
- CASE|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts|224|未判定|Proposal integration経由の直接起動拒否が欠落するとGate境界の利用が変わり得る|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:224; tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:31: Gate単体の31行とは入口が異なる。代替でintegration経由の同じ拒否を観測するか未照合。
- CASE|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts|245|未判定|クライアント由来の認可情報をGateへ渡すと権限・競合判断を偽装できる|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:245; tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts:543: 近接ケース543行との入力の偽装条件と全フィールドの一致を完全には照合していない。
- CASE|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts|301|残す|Snapshot欠落・読取失敗・世代不一致時にGateへ進むと古い情報で認可し得る|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:301; src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-integration.ts:149: 複数の読取失敗条件とGate未呼出しを観測する。
- CASE|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts|432|未判定|同時・逐次の再送でReservationを共有しないと二重処理が起こり得る|tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:432; tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts:543: 543行とのReservation入力・競合中のタイミングの同等性を比較する必要がある。
- CASE|tests/unit/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts|191|残す|Production Supervisorの再生成や再送で永続Reservationが共有されなければhandoffが重複する|tests/unit/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts:191; src/control-server/request/supervisor/requester-runner-supervisor.ts:184: fake Prismaを使い、再生成後の重複拒否とhandoff回数を確認する。実DBの保証までは確認していない。
- CASE|tests/unit/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts|257|残す|Production依存が未接続のとき処理を進めるとGateやhandoffの意図しない副作用が起こり得る|tests/unit/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts:257; src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-integration.ts:260: 依存欠落時のGate・handoff未実行とReservation未作成を観測する。
- CASE|tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts|112|未判定|PhaseとClaim状態が矛盾する場合にRunnerを選ぶと誤った担当先を選択し得る|tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts:112; tests/integration/awop-04-03-d1-supervisor-routing-validation.test.ts:728: 実際の入口と近接テストの矛盾条件・拒否観測の比較が必要。
- CASE|tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts|181|残す|RequestとContractのVersionを混同すると一方だけ古いProposalを受け入れ得る|tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts:181; src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:280: 両Versionを別々に古くした場合とContract情報不足を観測する。
- CASE|tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts|232|未判定|別ProjectのTask Plan参照を受け入れるとProject境界を越える|tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts:232; tests/integration/awop-04-03-r8-server-owned-proposal-boundary.test.ts:159: 実DBテストが同じ参照種別とProject reader呼出しを観測するか未照合。
- CASE|tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts|377|未判定|Task Planの複合読取でIDやContract scopeを落とすと別のPlanを参照し得る|tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts:377; src/control-server/persistence/task-plan-repository.ts:250: 実DB側が同じ複合キーと拒否条件を観測するか未照合。
- CASE|tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts|543|未判定|Server snapshotの認可情報と再送状態を共有しなければ認可偽装や重複処理につながる|tests/unit/awop-04-03-r8-server-owned-proposal-boundary.test.ts:543; tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:245: 245行と432行への統合候補だが、全入力と並行タイミングの同等性を確認できていない。
- CASE|tests/unit/awop-04-03-r9-task-plan-proposal-graph.test.ts|89|未判定|新規Proposal内Taskを既存Taskとして検索すると正常なPlanが拒否され得る|tests/unit/awop-04-03-r9-task-plan-proposal-graph.test.ts:89; tests/integration/awop-04-03-r9-task-plan-proposal-graph.test.ts:213: 同期validatorと製品入口の非同期validatorの共有経路、および実DBテストとの同等性が未確認。
- CASE|tests/unit/awop-04-03-r9-task-plan-proposal-graph.test.ts|112|未判定|重複・自己依存・循環を受け入れると実行できないTask graphを作り得る|tests/unit/awop-04-03-r9-task-plan-proposal-graph.test.ts:112; src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:280: 同期と非同期の検証経路がこれらの全条件を共有するか未確認。
- CASE|tests/unit/awop-04-03-r9-task-plan-proposal-graph.test.ts|157|未判定|外部依存のProject境界または存在確認が欠けると別Projectや不存在Taskへの依存を許し得る|tests/unit/awop-04-03-r9-task-plan-proposal-graph.test.ts:157; src/control-server/request/request-intake-result-ingress.ts:393: 製品側の非同期経路と同じ検証を行うか未確認。
- CASE|tests/unit/awop-04-03-r9-task-plan-proposal-graph.test.ts|211|未判定|既存Plan更新でTaskと依存の参照を検証しなければ既存状態と不整合になる|tests/unit/awop-04-03-r9-task-plan-proposal-graph.test.ts:211; src/control-server/request/supervisor/supervisor-proposal-validation.ts:314: 同期と非同期の更新経路、および代替観測の比較が必要。
- CASE|tests/unit/awop-07-06-c1-review-runner-offline-recovery.test.ts|116|未判定|Claim前後でRunner ownerを取り違えると指定外RunnerでReviewを行い得る|tests/unit/awop-07-06-c1-review-runner-offline-recovery.test.ts:116; src/control-server/conflict/conflict-review-runner-recovery.ts:315; requirements/07-conflict-and-gates.md:142: 定義からProduction呼出しまでの経路を確認できていない。
- CASE|tests/unit/awop-07-06-c1-review-runner-offline-recovery.test.ts|142|未判定|選択owner不在時に別Runnerへ代替するとReviewの所有境界を越える|tests/unit/awop-07-06-c1-review-runner-offline-recovery.test.ts:142; requirements/07-conflict-and-gates.md:152: Production呼出しと代替観測が未確認。
- CASE|tests/unit/awop-07-06-c1-review-runner-offline-recovery.test.ts|156|未判定|切断後に旧ExecutionやSessionを再利用すると古いReview結果が新しい実行に混入し得る|tests/unit/awop-07-06-c1-review-runner-offline-recovery.test.ts:156; src/control-server/conflict/conflict-review-runner-recovery.ts:345; requirements/07-conflict-and-gates.md:152: Product wiringと再開不整合の実際の観測経路が未確認。
- CASE|tests/unit/awop-07-06-c1-review-runner-offline-recovery.test.ts|208|未判定|Contract・Map・Executionが古い結果または重複結果を適用すると誤ったDecisionにつながり得る|tests/unit/awop-07-06-c1-review-runner-offline-recovery.test.ts:208; src/control-server/conflict/conflict-review-runner-recovery.ts:514: Decision適用までのProduction経路と近接ケースの観測が未確認。
- CASE|tests/unit/runtime-configuration.test.ts|8|未判定|正常なHTTP originが拒否されると設定利用側が起動または動作できない|tests/unit/runtime-configuration.test.ts:8; src/shared/runtime-configuration.ts:21: CONTROL_SERVER_URLを使う製品入口と正常値を観測する代替テストの比較が必要。
- CASE|tests/unit/runtime-configuration.test.ts|12|残す|欠落・不正URLを受け入れるか設定値をエラーに含めると誤設定や秘密値露出につながる|tests/unit/runtime-configuration.test.ts:12; src/shared/runtime-configuration.ts:21: 両設定キーと資格情報・path・query等を含む不正値を確認する。
- CASE|tests/unit/runtime-configuration.test.ts|31|残す|予期しない設定読取例外の詳細をhealth応答に返すと内部情報が露出する|tests/unit/runtime-configuration.test.ts:31; src/app/api/health/route.ts:6: 通常の設定不正とは別に例外時の固定応答を確認する。
- CASE|tests/unit/runtime-configuration.test.ts|48|残す|healthの設定不正応答に値が含まれる、または正常設定でも失敗すると運用上の診断と情報保護に影響する|tests/unit/runtime-configuration.test.ts:48; src/app/api/health/route.ts:6: 実際のhealth入口で欠落・不正・正常の応答を確認する。
- CASE|tests/unit/runtime-configuration.test.ts|70|未判定|Next設定読込時に不正originが通ると起動設定が不正になる|tests/unit/runtime-configuration.test.ts:70; src/shared/runtime-configuration.ts:21: Next設定ファイルとCIの別の起動検証で同じ失敗・秘密値非表示を観測するか未照合。

## Findings

- 報告（未検証）: 33宣言すべてを一度ずつ列挙したが、代替テストの具体的な同等性またはProduction wiringを確認できなかったものは未判定とした。
- 報告（未検証）: WAITINGのテストは再開成功を証明していない。旧ExecutionとConflict再確認不足を拒否した後の状態を観測している。
- 報告（未検証）: Conflict ReviewのRunner復旧ヘルパーは要件と対応するが、今回の調査では実製品からDecision適用までの到達経路を確認できなかった。

## Follow-up

- 未判定ケースについて、指定された近接テストの入力、失敗時の観測、Production入口との接続を照合する。
- 削除を提案する場合は、残す代替テストが同じ条件と副作用を観測することを確認する。
