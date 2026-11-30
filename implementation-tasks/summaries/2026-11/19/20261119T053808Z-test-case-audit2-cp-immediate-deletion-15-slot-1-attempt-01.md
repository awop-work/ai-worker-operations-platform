# test-case-audit2-cp-immediate-deletion-15 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-15
- Worker: slot-1
- Attempt: f75b4987-e822-40cc-9984-b781337f00ad
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:38:08.795Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f で指定27宣言を調査し、13件を削除可、13件を残す、1件を未判定とした。旧Queue評価の11件は製品呼出元がなく、移設を削除条件にする必要はない。未判定の1件は永続化済み旧Execution IDの到達条件を確認し切れていない。調査は読み取りのみで、テストやDB操作は実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; 指定台帳・テスト・実装・CIの静的照合: HEADは指定コミットと一致。対象27宣言を以下に報告する。テスト実行なし。
- CASE|tests/unit/awop-06-05-queue-ordering.test.ts|72,94,107,131,171,224,263,294,336,364,378|削除可|各宣言は旧evaluateQueueまたはその内部の循環検査だけを呼ぶ。指定範囲内の呼出元はテストのみで、現在の製品経路には結果が渡らないため、これらの観測を移設する必要はない。製品のFIFOや依存条件の必要性自体は否定しない|src/control-server/task-assignment/queue/queue-ordering.ts:190,621,637; src/control-server/task-assignment/cli-task-receipt-production.ts:968; tests/integration/awop-06-05-queue-ordering.test.ts:340: 静的照合
- CASE|tests/unit/awop-06-08-resume-priority-execution.test.ts|153|残す|複数の再開可能候補から古い候補を選び、再開不可候補を除く観測がある。製品選択も候補をソートし、近接DBテストはWAITING候補が1件なので順序逆転を検出しない|src/control-server/task-assignment/queue/queue-repository-operations.ts:403; src/control-server/task-assignment/queue/queue-scheduler.ts:223; tests/integration/awop-06-08-resume-priority-execution.test.ts:1286; .github/workflows/ci.yml:35: 静的照合
- CASE|tests/unit/awop-06-08-resume-priority-execution.test.ts|252|未判定|固定の安全なエラー文を検査する。taskIdと真偽値は製品側で準備されるが、DBから読んだ旧Execution IDに不正値が到達し得るかと、その例外が外部へ露出するかを確認し切れていない|tests/unit/awop-06-08-resume-priority-execution.test.ts:270; src/control-server/task-assignment/queue/waiting-resume.ts:99; src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts:313,545: 到達条件と例外の伝播先が未確認
- CASE|tests/unit/awop-06-08-resume-priority-execution.test.ts|287|削除可|HELDと不正なactor・executionを同時に与えたときの検証順と理由を検査するが、製品呼出元はleaseStatusにRELEASEDを固定し、拒否理由も使わず非READYを一律拒否する。検査順を変えてもこの宣言固有の製品観測は残らない|src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts:545,564; src/control-server/task-assignment/queue/waiting-resume.ts:168: 静的照合
- CASE|tests/unit/awop-06-08-resume-priority-execution.test.ts|323|残す|再開時の新旧Executionと旧試行の無効化を通常検証で観測する。DB代替は通常PRのDB無効入口では実行されず、旧試行を誤って有効とする回帰がその入口で失われる|tests/unit/awop-06-08-resume-priority-execution.test.ts:344,360; tests/integration/awop-06-08-resume-priority-execution.test.ts:633; src/control-server/workflow/execution-management-read.ts:402; .github/workflows/ci.yml:35,75: 静的照合
- CASE|tests/unit/awop-06-08-resume-priority-execution.test.ts|373|残す|復旧後世代に結び直したClaimと新Executionを、旧ExecutionがINVALIDATEDの条件で許可する。DB代替は通常PRの必須DB一覧にないため、この条件の許可回帰が通常入口から失われる|tests/unit/awop-06-08-resume-priority-execution.test.ts:381; tests/integration/awop-06-08-resume-priority-execution.test.ts:1169; src/control-server/workflow/execution-management-read.ts:402; .github/workflows/ci.yml:35,75: 静的照合
- CASE|tests/unit/awop-06-09-r4-safety-product-paths.test.ts|14|残す|正常なRunner stop証明を抽出・正規化できない故障を通常のDB無効チェックで検出する。DB製品経路はPRのcritical gateに含まれるが、同じ通常入口では実行されない|src/control-server/runner-transport/task-transport.ts:2440; src/control-server/task-assignment/queue/waiting-lease-release-policy.ts:237,285; tests/integration/awop-06-09-r4-safety-product-paths.test.ts:777,802; .github/workflows/ci.yml:35,88: 静的照合
- CASE|tests/unit/awop-07-02-determinism-unknown.test.ts|168|残す|製品が渡すSnapshotラッパーを繰り返し評価し、結果とevidenceのfreezeを確認する。生入力の近接テストはラッパー抽出の故障を検出しない|src/control-server/conflict/conflict-semantic-impact.ts:368,476; src/control-server/persistence/task-plan-workflow-admission.ts:201; tests/unit/awop-07-02-semantic-impact.test.ts:165: 静的照合
- CASE|tests/unit/awop-07-02-semantic-impact-review.test.ts|269|残す|未知操作RENAMEを独立扱いすると必要なレビューを通さず登録し得る。不完全MODIFYは近接85行で代替されるが、RENAME入力とunknownの観測は代替されない|src/control-server/conflict/conflict-semantic-impact.ts:256,315; src/control-server/persistence/task-plan-workflow-admission.ts:209; tests/unit/awop-07-02-determinism-unknown.test.ts:85: 静的照合
- CASE|tests/unit/awop-07-02-semantic-impact.test.ts|147|残す|正常な意味情報を持つ側と、IDのないAPI記述を持つ側を比較してレビューとunknownを確認する。不正記述を独立扱いする回帰は、意味情報そのものがない近接ケースとは異なる|tests/unit/awop-07-02-semantic-impact.test.ts:18,148,157; tests/unit/awop-07-02-determinism-unknown.test.ts:69; src/control-server/conflict/conflict-semantic-impact.ts:234,494: 静的照合
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|254|残す|現行の保持ReservationでWAITING_RESUMEを許可する。DB代替は同条件の許可を確認するが通常PRのDB無効入口では実行されず、正当な再開を拒否する回帰が失われる|src/control-server/conflict/conflict-decision-application.ts:1105; tests/integration/awop-07-03-conflict-decision-apply.test.ts:368,378; .github/workflows/ci.yml:35,75,152: 静的照合
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|270|削除可|空statusと同一IDの重複投影、getter読取順を検査する。製品のstatusはDB制約で空値を拒否し、IDは主キーで重複せず、読取順は製品観測ではない|src/control-server/conflict/conflict-decision-application.ts:294,1005; prisma/models/task-workflow.prisma:302; prisma/migrations/00000000000001_awop_table_definitions/migration.sql:1377: 静的照合
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|296|残す|Reservation未作成の初回phaseを許可する。DB代替は同じ許可後にReservationを取得するが通常PR入口ではDBを無効にしており、初回受領不能の回帰をそこで検出できなくなる|src/control-server/conflict/conflict-decision-application.ts:1141; tests/integration/awop-07-03-conflict-decision-apply.test.ts:164,193; .github/workflows/ci.yml:35,75,152: 静的照合
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|310|残す|両phaseで現行Generationを許可し旧Generationを拒否する。DB代替の旧Generation拒否だけでは現行Generationを誤って拒否する故障を両phaseで検出しない|tests/unit/awop-07-03-conflict-decision-application.test.ts:337; tests/integration/awop-07-03-conflict-decision-apply.test.ts:294,337; src/control-server/conflict/conflict-decision-application.ts:1043: 静的照合
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|367|残す|呼出側がDecision結果またはGenerationを偽装しても保存値で拒否する。DB代替は存在するが通常PRのDB無効入口では動かず、信用境界の回帰がその入口から失われる|tests/unit/awop-07-03-conflict-decision-application.test.ts:384,409; tests/integration/awop-07-03-conflict-decision-apply.test.ts:244,294; src/control-server/conflict/conflict-decision-application.ts:1191; .github/workflows/ci.yml:35,75,152: 静的照合
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|502|残す|Snapshotと同じrevisionでもRELEASEDならWAITING_RESUMEを拒否する。DB代替はstatus変更時にversionも増加させるため、statusを無視してrevisionだけ確認する故障を同条件で検出しない|src/control-server/conflict/conflict-decision-application.ts:328,1105; tests/integration/awop-07-03-conflict-decision-apply.test.ts:397,422: 静的照合
- CASE|tests/unit/awop-07-03-conflict-decision-application.test.ts|522|残す|確定競合でeligible=falseかつ再評価不要を返す。DB代替はstatusとcodeのみを確認し、requiresReevaluationの誤りは後続eligibility変換の分岐を変え得る|src/control-server/conflict/conflict-decision-application.ts:1021,1160; src/control-server/conflict/conflict-eligibility-contract.ts:158; tests/integration/awop-07-03-conflict-decision-apply.test.ts:284: 静的照合

## Findings

- 報告（未検証）: 旧台帳の移設条件をそのまま採用せず、旧Queue評価と循環検査の呼出元を確認した。指定範囲の製品コードには呼出しがない。
- 報告（未検証）: Reservation statusの空値と重複IDは実DBの制約により生成できない。270行のgetter読取順も製品の返却・永続化結果ではない。
- 報告（未検証）: DB代替の有無と実行入口を分けて判定した。安全処理のDBテストはPR critical gateに含まれるが、通常チェックはDB無効である。

## Follow-up

- 252行を確定するには、旧Execution IDの書込み時の検証と、resume例外がAPI応答やログへ伝播する経路を追跡する。
