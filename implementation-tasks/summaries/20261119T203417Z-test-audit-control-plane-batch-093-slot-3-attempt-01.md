# test-audit-control-plane-batch-093 実行Summary

- Task: test-audit-control-plane-batch-093
- Worker: slot-3
- Attempt: 10ccfa16-4535-4717-a038-0e19804ad7ee
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T20:34:17.622Z

## 実行結果

静的調査による分類。対象 tests/unit/awop-04-13-result-continuation.test.ts は test() 宣言44件、通常登録される実行時テスト44件。登録を生成するループはなく、ループは各テスト内の複数入力を検査する。主分類は A 35、C 1、U 8、B/D/E/F 0。Aは重要な境界を検出するとの判断であり、全リポジトリでの唯一性を証明したものではない。Uは価値や代替の十分な証拠が得られないもの。実行状態と価値は重なり得るが、今回実行状態は静的に推定したのみ。テスト実行・外部接続・変更なし。提供された開始時HEADは基準926772ffe2e8b13644de942190671860012db6c7と一致する短縮IDであり、その後のHEADは確認していない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象ファイル全1731行、package.json、tsconfig.control-plane-tests.json、CI workflow、compiled-test runnerおよびgate除外実装: 44宣言、44通常登録、動的登録0を確認。テスト内の反復は別登録として数えない。
- テスト実行: 契約により未実行。CI登録は構成の静的確認のみ。

## Findings

- 報告（未検証）: CI: .github/workflows/ci.yml:18-39 のcheckはPRと手動起動で npm run check、RUN_DATABASE_INTEGRATION=0。package.json:45,52-55、tsconfig.control-plane-tests.json:69、scripts/quality/run-compiled-tests.ts:44-55,71-125 により対象をコンパイルし通常テストとして発見する構成。scripts/quality/database-gate-test-paths.ts:11-13,126-152 の除外はintegrationパス限定。成功したCI実行の実証ではない。
- 報告（未検証）: 以下の行番号はすべて tests/unit/awop-04-13-result-continuation.test.ts。各項目は単一の登録テストであり、括弧内はテスト内で繰り返す入力。
- 報告（未検証）: 49 U — Production composition rejects invalid measured admission policies: null、空、負のcapacityを拒否しclient未生成を確認。policy境界は有意義だが他の試験との独自性未確認。
- 報告（未検証）: 60 U — Production composition accepts normalized or absent policy: undefinedと正規化policyがAPP_BASE_URL設定エラーまで進むことのみ確認し、実際のpolicy利用は未検証。代替と重要度は不明。
- 報告（未検証）: 100 U — claim preserves canonical workflow record and digest: CLAIMED、workflowとenvelope digestを検査。同じ入力・faultを検出する代替を調べ切れていない。
- 報告（未検証）: 108 A — JSONB key order: traceキー順を反転した保存データから元workflowと発行時digestを復元し、保存・配送間の順序非依存を検査。
- 報告（未検証）: 138 U — workflow Validation Command validator outcome: 正常digestと不正baseCommitShaのfield付き失敗を検査。公開boundary上の独自性・代替は未確認。
- 報告（未検証）: 148 A — workflow ingress genuine Validation Command failure: 不正baseCommitShaをfield付きで返しtransaction開始を阻止。
- 報告（未検証）: 165 A — production transport workflow validation failures: 不正Validation commandとEvaluator resultVersionの二入力で外向き拒否codeと安全なdiagnosticを検査。mock transactionであり実DB保証ではない。
- 報告（未検証）: 256 A — Implementation START scope: 空forbiddenScopeを許可し、空・範囲外executionScope、型不正・重複forbiddenScopeを拒否。
- 報告（未検証）: 266 A — Validation claim projection: wire payloadとdomain outbox digestの区別、contentIdentifier変更、実行指定欠落、未発行args、誤digest、未発行command/argsを拒否。
- 報告（未検証）: 304 A — Implementation Result dispatch: シリアライズ済み発行STARTを受理し、差し替えcommand、未検証contentIdentifier、task version変更を拒否。
- 報告（未検証）: 373 A — workflow Result validation failure: Result/Evidence書込み後のvalidation失敗がtransaction callbackから例外となること、失敗の分類とinfrastructure errorの伝播を検査。rollback自体はmockが手動で行い、DBの原子性を証明しない。
- 報告（未検証）: 433 A — pending workflow drain: 不正Validation commandで回復処理のtransaction callbackが失敗しcommitしないことを検査。mockのみで実DB rollbackの証明ではない。
- 報告（未検証）: 474 A — Implementation continuation: 正規domain ResultからVERIFYINGとValidation outboxを生成し、execution・content・base・contract・digestとevidenceを検査。
- 報告（未検証）: 507 A — passing Validation continuation: JSON化されたImplementation Evidenceを復元し、validation resultを結び付けたEvaluatorを発行。
- 報告（未検証）: 540 A — Validation continuation different Execution: 別executionの保存Evidenceを拒否しoutbox未作成を検査。
- 報告（未検証）: 571 A — Evaluator dispatch: PASS/FAILの両方と異なるresult ID、不正result/input version、保存evaluation/validation不整合、失敗時Supervisor発行を検査。内側入力はfault={invalid-evaluation,saved-evaluation-mismatch}、DB codeと外部code={(P2034,TASK_TRANSPORT_UNAVAILABLE),(P2004,TASK_TRANSPORT_INGRESS_REJECTED)}。回復rollbackと診断秘匿も検査するがrollbackは手動mock、read-order検査も混在。
- 報告（未検証）: 879 A — replan rejection: failureClassification欠落を拒否し、書込み後にtransaction callbackが失敗することを検査。rollbackの配列消去はmockによる。
- 報告（未検証）: 935 A — Validation dispatch: stage、contract version、command ID、result IDの各変更を永続化開始前に拒否。
- 報告（未検証）: 956 A — claim trace: projectId、repositoryId、taskId、executionId、runnerId、runnerSessionId、commandId、operationIdおよびrestoreGenerationの不一致を拒否。
- 報告（未検証）: 963 A — claim failure diagnostics: P2004、EVALUATOR_INPUT_TRACE_MISMATCH、EVALUATOR_REPLAN_CONTRACT_STALE、EVALUATOR_RESULT_ACCEPTANCE_RESULT_MISMATCH、COMMAND_RESULT_REPOSITORY_IDENTITY_CONFLICT、COMMAND_REPLAY_RESULT_INVALID、COMMAND_RESULT_REPOSITORY_AUTHORIZATION_AUDIT_APPEND_FAILED、RUNNER_TASK_CHECKPOINT_RECEIPT_INVALID、未知codeを分類し、private error/cause非開示とdigest不一致境界を検査。
- 報告（未検証）: 998 U — production Result authorization diagnostics: P2004をRESULT_AUTHORIZATIONに写像しprivate情報を隠す。重要な秘匿検査だがこの特定boundaryの独自性は未確認。
- 報告（未検証）: 1018 U — workflow substep diagnostics: P2034、RUNNER_TASK_CHECKPOINT_RECEIPT_INVALID、未知codeのcause allowlistと非開示。類似diagnostic検査との差異の必要性は未確認。
- 報告（未検証）: 1042 U — Task state failures: persistence error、invalid input、外部project lifecycle failureを直接とworkflow causeの2形態で分類。重要な秘匿境界だが他試験との独自性未確認。
- 報告（未検証）: 1084 A — transport does not trust Validation Command codes: 実際の例外、偽cause、偽code、workflow wrapper、二重causeなど7形態をUNCLASSIFIEDにし、偽装diagnosticを防ぐ。
- 報告（未検証）: 1125 A — failure diagnostics metadata getters: code/cause/outcomeのgetter付き4例が実行されず安全な診断になることを検査。
- 報告（未検証）: 1151 A — workflow result trace: projectId、repositoryId、taskId、executionId、runnerId、runnerSessionId、operationIdの不一致をdomain ingress前に拒否。
- 報告（未検証）: 1170 A — durable workflow Evidence: JSONB順変更に耐え、operation identity変更とdigest改ざんを拒否。
- 報告（未検証）: 1185 A — workflow Evidence classification: 不正summary 4種、source/ownership/status/kind/digest変更5種を拒否。
- 報告（未検証）: 1200 A — workflow Evidence replay: DB CHECKに適合するkind/source/ownership/status、同一replayの書込み1回、task/execution/contract/generation/valueおよび分類の衝突拒否を検査。
- 報告（未検証）: 1236 C — workflow Evidence replay read order: taskId、executionId、contractVersionId、evidenceKind、sourceKind、ownershipKind、status、restoreGeneration、contentDigest、safeSummaryの10種でProxy読取順が最初の不一致で停止することを要求。拒否結果自体は1200にもあるが、この主分類は読取順という私的実装詳細であり、Bの完全重複と断定しない。
- 報告（未検証）: 1266 A — Supervisor decisions: 不正nextAction、別user、DONE状態、二つのIMPLEMENTATION payloadを拒否しNO_ACTIONを受理。
- 報告（未検証）: 1282 A — shared START metadata: STOPとschemaVersion 2をDBアクセス前に拒否。
- 報告（未検証）: 1295 A — START current authorization: valid、alternative valid、task、plan、assignee、kind、execution、invalid/caller/server generation、claim、claim owner、lease、runner、session、binding、membership、missing permission、contract、throwing getterの20シナリオを検査。認可拒否は重要だが正確なproperty読取順・exception priorityにはC的側面があり、単独テストを一括分類している。
- 報告（未検証）: 1382 A — Supervisor replan: 別project/task/plan/contract、異なるversion、未承認goal、DONE追加を拒否し、現在のbounded proposalを受理。
- 報告（未検証）: 1404 A — Finalizer input: serialization後も操作IDが安定しcommit/pushが別ID、verificationを維持、別executionとbase変更を拒否。
- 報告（未検証）: 1426 A — Scope stop: 契約内scope拡張はAssignee承認、契約外はRequester再承認とし、write禁止・依存scope・不正requestedScopeを検査。
- 報告（未検証）: 1454 A — Impact verification: {gate:PASS}、偽result、nullをreceiptとして拒否しDBアクセスを防止。
- 報告（未検証）: 1464 A — Supervisor Impact Draft: execution/content/receipt linkageを保持し、負generation、余分resultKind、空execution、未検証content、scope外node、proof欠落を拒否しwriteを防止。
- 報告（未検証）: 1501 A — completed workflow replay: 同一Resultとsequenceとdurable continuationだけを許し、異なるsequence/result/output/executionまたはcontinuation欠落を拒否。
- 報告（未検証）: 1554 A — normal Checkpoint claim: 全階層のJSONB順変更からcanonical carrier/digestを復元し、STOPも受理。
- 報告（未検証）: 1576 A — normal Checkpoint claim rejection: CANCEL、誤digest、source自己参照2種、carrier/source追加field、不正contract、version 0を拒否。
- 報告（未検証）: 1598 U — Planned Impact adapter: protocol parserとの結果比較、別project evidence・余分taskId・不正accessMode・NaN・getterをscope errorへ写像。adapter契約の独自性および別試験との同一境界は未確認。
- 報告（未検証）: 1616 A — Checkpoint persistence transaction failure: P2034と未知DB codeを再認可boundaryで安全に分類しprivate causeを公開せず、追加commandなしを検査。
- 報告（未検証）: 1657 A — Explore Supervisor: 不正factsをtransaction前に拒否し、sourceResultId、保存resultId/digest/outputの不一致と正常なreceipt到達を検査。ループのmismatch={sourceResultId,savedResultId,savedResultDigest,savedResultOutput,none}。正常例も実receipt完了ではなく、mockによる意図的例外まで。
- 報告（未検証）: 要件の根拠例: spec requirements/04-workflow.md:134,156-160,176-178,190-192 はSupervisor判定、検証Snapshotの紐付け、変更後の再検証、現時点認可と再送・再開を規定する。対象ユニットのmock結果は実DBトランザクションや実際のCI成功の代替証明ではない。
- 報告（未検証）: B/Eは同じ入力境界・結果・faultを持つ具体的代替を確認できず付与しない。Dは実際の不実行条件を確認できず付与しない。Fは互換性と動的参照を含む到達不能・廃止の証拠がなく付与しない。

## Follow-up

- Uの8件について、同じ入力・境界・結果・faultを検出する具体的代替を比較し、必要なら再分類する。
- 実DBのrollback・競合保証とCI成功履歴は本調査では未検証。
