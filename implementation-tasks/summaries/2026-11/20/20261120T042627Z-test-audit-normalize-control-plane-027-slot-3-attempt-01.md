# test-audit-normalize-control-plane-027 実行Summary

- Task: test-audit-normalize-control-plane-027
- Worker: slot-3
- Attempt: 2dec1361-02b5-4cc7-b4cb-256a8b9e1857
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T04:26:27.887Z

## 実行結果

独立した静的照合: 5ファイル、18宣言、展開後の登録可能ケース18件。内在的分類はA=18、B/C/D/E/F/U=0。CI選択は別集計で18件すべて通常checkではskip、列挙されたDB gateでは対象外。実行数・成功数は観測していない。元報告は18件を主分類D、二次価値Aとしており、対象ケースと価値評価は一致するが、本報告は実行選択と内在的価値を分離した。

## 変更Path

- なし

## 検証

- 静的読取のみ（テスト実行なし）: 対象5ファイル、元報告、関連要件、production import先、関連unit、CI・DB gate登録を照合。実行結果・CI成功は未確認。

## Findings

- 報告（未検証）: 根拠と範囲: 元報告は spec:implementation-tasks/summaries/2026-11/19/20261119T153442Z-test-audit-control-plane-batch-027-slot-3-attempt-01.md:10-44。要件は spec:requirements/07-conflict-and-gates.md:98-108,122,170-182 および spec:requirements/10-deployment-and-quality.md:134。以下のパスは特記がなければcontrol-plane相対。各項目は1宣言・登録可能1ケース。fixtureループは登録を増やさず、apply:337の2 phaseも1テスト内の反復。
- 報告（未検証）: selection: tsconfig.control-plane-tests.json:87-91 に5ファイル、package.json:43-45,51-53 と scripts/quality/run-compiled-tests.ts:44-60,80-85,98-123 がコンパイル済みテストを発見・gate対象を除外して起動する。scripts/quality/database-gate-test-paths.ts:4-9,109-123 の除外登録先に対象なし。通常checkは .github/workflows/ci.yml:33-39 でRUN_DATABASE_INTEGRATION=0のため、全18本体がskip。
- 報告（未検証）: selection続き: PRの明示DB gateは .github/workflows/ci.yml:41-105、手動gateは同:112-151,158-199 と .github/actions/run-{foundation,workflow,product}-database-gates/action.yml の各列挙で、対象5ファイルを含まない。実行actionは .github/actions/run-database-gate/action.yml:31-35,54-63,79-98 で指定ファイルのみを実行する。通常check到達やCI成功は未観測。opt-in時、read/scope 3ファイルは不適切なDB URLでbefore失敗、apply/persistenceはdatabaseEnabled=falseでskipする。
- 報告（未検証）: tests/integration/awop-07-01-conflict-snapshot-read.test.ts:337 — A、1/1: contract、base commit、map、queue、claim、reservation、identity hashとmap参照の実DB読取。snapshot構築の複数DB関係を検出し、単なる純粋関数testでは代替できない。
- 報告（未検証）: tests/integration/awop-07-01-conflict-snapshot-read.test.ts:357 — A、1/1: 同一TaskのBASELINEを除きPLANNEDだけを読む。src/control-server/conflict/conflict-snapshot.ts:333-351 のDB絞り込みと対応。
- 報告（未検証）: tests/integration/awop-07-01-conflict-snapshot-read.test.ts:401 — A、1/1: 不在Taskでreadが失敗した際、caller transaction内の先行project更新もrollbackされることを検証。
- 報告（未検証）: tests/integration/awop-07-01-conflict-snapshot-read.test.ts:415 — A、1/1: repository version変更でcomparison.changedとREPOSITORY changedReferenceを検出。comparisonは src/control-server/conflict/conflict-snapshot.ts:246-275。
- 報告（未検証）: tests/integration/awop-07-01-conflict-snapshot-read.test.ts:436 — A、1/1: TaskRepositoryのbaseCommitSha変更で参照は同一でもinput hashとchangedが変化。:467とはDBフィールドが異なり、片方だけでは他方の読落しを検出できない。
- 報告（未検証）: tests/integration/awop-07-01-conflict-snapshot-read.test.ts:467 — A、1/1: TaskRepository scope変更によるhash変化と参照差分なしを検証。:436のbase commitとは異なる入力。
- 報告（未検証）: tests/integration/awop-07-02-conflict-snapshot-reservation-scope.test.ts:433 — A、1/1: 他Taskの別repository reservation/claimを参照として保持しつつ、物理対象を拡張せず、順序反転・反復でもNO_CONFLICTを維持。対象選別は src/control-server/conflict/conflict-snapshot.ts:411-432。task-scope:371は他Task impactの混入を扱い、別repository reservationの同一入力を代替しない。
- 報告（未検証）: tests/integration/awop-07-02-conflict-snapshot-task-scope.test.ts:371 — A、1/1: 3 Taskのimpactを各Taskに分離し、map/evidenceとcanonical node、およびA/Bのphysical・semantic NO_CONFLICTを検証。snapshot.ts:339-351 のprojectId/taskId絞り込みに対応。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-apply.test.ts:164 — A、1/1: reservation不在の初回recheckを許可し同一Serializable transaction内でreservationを作成。実際のproduction receipt呼出しや失敗時rollbackは未検証。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-apply.test.ts:244 — A、1/1: 呼出側の偽NO_CONFLICTよりDB保存済CONFIRMED_CONFLICTを優先。src/control-server/conflict/conflict-decision-application.ts:1207-1226 が保存済Decisionとcurrent snapshotを読む。tests/unit/awop-07-03-conflict-decision-application.test.ts:340 は近いがmock transactionでDB round-tripは代替しない。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-apply.test.ts:294 — A、1/1: snapshot一致かつ偽generation提示でもrestore前Decisionを両phaseで拒否し再評価を要求。application.ts:1254-1262 のgeneration fenceに対応。tests/unit/awop-07-03-conflict-decision-application.test.ts:283-337 は同じphaseをmockで確認するが実DB generation切替は扱わない。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-apply.test.ts:368 — A、1/1: 変更前allowed、DB reservation revision増加後staleおよびRESERVATION変更を検出。逐次更新であり同時raceの証明ではない。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-apply.test.ts:397 — A、1/1: DB上でRELEASEDかつversion増加後にRESERVATION_REQUIRED／RESERVATION_NOT_AVAILABLE。タイトルと異なりstatusのみの変更は検証しない。tests/unit/awop-07-03-conflict-decision-application.test.ts:475-492 は同一revisionのreleasedを検証するがDB再読取はしない。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-apply.test.ts:442 — A、1/1: 2 DB clientでrecheck後apply中のreservation release防止を検証する意図。:491-505の50ms待機はrelease側が実際にupdateへ到達したことを同期しておらず、ロック欠落が常に検出されるとは限らない。判定の頑健性は未解決であり、実行成功の証明でもない。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-persistence.test.ts:178 — A、1/1: Decision・snapshotのcreate、read、findBySnapshot、listの実DB round-trip。src/control-server/persistence/conflict-decision-repository.ts:360-408,410-446 の永続化経路。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-persistence.test.ts:192 — A、1/1: duplicate snapshotを拒否し、異なるProjectから既存・不在Decisionがどちらもnull。repository.ts:410-427 の複合lookupを検証。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-persistence.test.ts:209 — A、1/1: stale restore generationでcreateがfence拒否されDecisionが残らない。repository.ts:365-369 と対応。
- 報告（未検証）: tests/integration/awop-07-03-conflict-decision-persistence.test.ts:234 — A、1/1: invalid snapshotによる失敗が先行project変更をrollbackし、Decisionも挿入されない。repository.ts:379-381,407 とtransaction-bound経路を通す。
- 報告（未検証）: 実装接続: 直接import先のsnapshot readとDecision application/repositoryを確認。recheckは src/control-server/task-assignment/cli-task-receipt-production.ts:1031、src/control-server/task-assignment/queue/waiting-task-authoritative-state.ts:484 からも使われる。ただし当該テストが各production flow全体を検証するとは主張しない。B/Eとするには同じ入力・結果・障害と実境界保証を保つ具体的代替が必要だが、調査した近接unitだけでは証明できない。Fを示す互換・移行・動的参照の網羅的根拠もなく廃止を提案しない。

## Follow-up

- apply.test.ts:442 の競合検証はrelease側が更新を試行したことを同期できる証拠を検討し、実DBで検証する。
- 18件は現行CIで本体を実行しないため、必要なDB gateへの選定を別途判断する。
