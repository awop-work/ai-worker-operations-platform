# state-refactor-design-20261022 実行Summary

- Task: state-refactor-design-20261022
- Worker: slot-1
- Attempt: e0e8ef22-4fee-4f85-b870-7af8df5c8800
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-22T15:22:49.861Z

## 実行結果

最小の次回実装は、Cancel開始処理のエラー変換を既存assertTaskCancelAllowedへ集約する変更。Phase3AはRequest内の計画レビュー認可照合だけを局所共通化し、Task Transportの状態・Transaction分割は見送る。変更・テスト実行なし。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADは93ca4c41936eb79ef1723899aabe3c2238b3f7de。開始時・終了時とも既存変更は.github/workflows/ci.yml、.nvmrc、README.md、package-lock.json、package.json。操作による変更なし。
- 対象3ファイル全文、直接の呼出経路・関連helper・既存テスト・要件・共通Skillの静的読解: 実体はsrc/control-server配下。公開入口、正規化、認可、Decision、DB更新、エラー変換、再送・復旧経路を照合した。
- build / tests / lint / install: 読み取り専用契約に従い未実行。テストの成功や実DBでの同値性は主張しない。

## Findings

- 報告（未検証）: 【提案・Phase3B】src/control-server/task-assignment/cancel-state-machine.ts:1302のevaluateTaskCancelState呼出しを、同ファイル:757のassertTaskCancelAllowedへ置き換え、直後の重複エラー変換だけを削除する。DONE、Version、Execution、projection不整合、その他拒否の変換は同一。既存公開関数を使うため、新規ファイル・型・Import・wrapperは不要。
- 報告（未検証）: 【維持・Cancelの責務と順序】cancel-state-machine.ts:868が入力shape・reason/cancelReason aliasを正規化し、:1083が現在のMembershipから役割を解決、:660が純粋判定、:1142が呼出元Transaction内の更新を所有する。Transaction入口のDONE/CANCELING/CANCELED拒否はVersion判定より先だが、純粋判定はVersion→Execution→状態の順。この差とactorRoleヒントを信用しない再認可を残す。inferActorRoleの重複適用も今回の変更には含めない。
- 報告（未検証）: 【維持・Cancelの原子性】src/control-server/task-assignment/task-state-repository.ts:1690付近がSerializable実行・競合再試行・Repository公開エラー変換を所有する。cancel-state-machine.ts:1399以降のTask CAS→Execution失効→通常Command失効／Safety CANCEL保存→Claim／Lease解放→Queue除去→履歴→Auditを分断しない。既存Safety markerは失効対象外。Change Reservation解放・CANCELED確定・terminal再送はcancel-terminal-transaction.ts:48以降の別責務として残す。
- 報告（未検証）: 【提案・Phase3A】src/control-server/request/request-plan-control.ts:1970、:2039、:2175は同じTASK_PLAN_REVIEW認可結果の本人・Project・operation照合を持つ。同ファイル内の非公開isPlanReviewAuthorizationAllowed(decision, projectId, userId)程度へ集約する価値がある。認可I/Oは各呼出箇所に残し、readTaskPlanの例外時false、mutationの拒否・例外伝播を維持する。新規ファイル・Importは不要。承認済みPlan、Requester本人、未割当Task、Versionの後続チェックは別規則なので統合しない。
- 報告（未検証）: 【観察・Requestの処理経路】request-plan-control.ts:1040付近のdispatchConversationは現在Runner確認→既存Command照合→WAITING／送信→保存を調整する。appendMessageは本人・世代確認後にメッセージを保存し、Webではconversation-reply-recovery.ts:88へ委譲する。acceptConversationResultはparse→本人／Generation／Session→Command対応→完全一致再送→Intake／仕様意図／安全停止／承認後Planの順。承認後Planでは同ファイル:2530付近のapplyReservedResult内でlock・承認・Evidence確認とPlan／Task／APPLIED receiptをまとめる。この順序を抽出の都合で動かさない。
- 報告（未検証）: 【維持・Requestの状態所有者】request-plan-control.ts:997以降のlocal Map群はfallback・cache・in-flight重複抑制に役割があり、同じMap構文だけでは不要と判断できない。Productionはrequest-production-composition.ts:660以降で永続Operation store、replyRecovery、transaction-bound Plan repositoryを接続している。request-conversation-transport.ts:678以降のreserve／complete／releaseと、conversation-reply-recovery.tsのUNSENT／PENDING／UNCONFIRMED判定も独立した状態所有者として残す。公開aliasの削除は提案しない。
- 報告（未検証）: 【維持・Task Transport】src/control-server/runner-transport/task-transport.ts全文を確認。claim正規化:619以降、外部入力／digest／identity確認:1020付近、authoritative認可:2011、Result作用:2692、Production配線:3348以降に既存の境界がある。今回はファイル移動・汎用Decision層を追加しない。resultPayloadRecord(:2410)は不正なnested resultをfallbackする一方、safeResultPayloadRecord(:2416)は拒否するため、同名化・共通化は挙動変更になる。CLI／Web receipt、Validation command、CHECKPOINT／STOPのdigest投影とaliasも維持する。
- 報告（未検証）: 【維持・Transportの代表経路】通常Resultは現在Session／Generation／Binding／Membership／Claim／Leaseを検査し、保存Transaction内で再認可する。STARTINGのResultとWAITING eventは個別例外。WAITING安全停止はSTARTのINTERRUPTED＋started=true、またはSTOP/CHECKPOINTのSUCCEEDEDと停止証明が必要で、期限切れLease越えは最新Execution等の追加照合が必要。完全一致の停止Result再送だけがRELEASED Leaseを越え、workflow再送は保存Result／Evidence／継続済み記録・現在Contractを照合する。CANCELINGではINVALIDATED Execution・CANCELED Claim・RELEASED Leaseと明示CANCEL STOPを使う。これらのbooleanを単一isValidへ圧縮しない。
- 報告（未検証）: 【維持・エラーと副作用】Runner HTTPの400／401／409／503はsrc/app/api/runner/v1/messages/route.tsとcommands/claim/route.tsが所有し、内部diagnosticは公開しない。Requestはrequests/route-implementation.ts:149が既存APIの分類へ接続する。task-transport.ts:2723以降のProvider audit、workflow受付、通常Result保存は現在の捕捉範囲が異なる。共通catchやsummaryの先行計算は失敗優先順位・作用順を変えるため対象外。:2803以降のboundary変数は診断段階であり、業務Stateとして再設計する必要はない。
- 報告（未検証）: 【根拠・不変条件】spec:requirements/03-request-contract.md §5.1・§6.1、02-project-access.md §4.3、07-conflict-and-gates.md §12.5、12-acceptance-scenarios.md §20.1が、本人認可、古いExecution拒否、一度だけの適用、Cancelの解放と監査を要求する。requirements/13-decisions.md:182および08-maps.md:225のPhase1例外も維持する。Map未同期だけでDONEを止めずbaselineMapUpdated=falseと既存Versionを保持し、Human GateやFinalizer検証を省略せず、DBエラーの503分類修正を混ぜない。Repository境界はdocs/architecture/system-architecture.mdに従い、固定@awop/protocol公開subpath・既存alias／.js解決を維持する。
- 報告（未検証）: 【検証設計】Cancelはtests/unit/awop-07-11-c0-cancel-state-machine.test.tsの許可・役割・DONE・旧Execution拒否と、tests/integration/awop-07-11-c0-cancel-state-machine.test.ts:317/:455/:524/:615、awop-07-11-c2-cancel-auth-offline-races.test.ts:290/:371の一回適用・Safety保持・再認可・Audit rollbackを使う。assertTaskCancelAllowedのVersion／Execution／invariant／一般拒否の公開エラー対応は現unitで十分に固定されていないため、同じunitファイルに最小のケースを補う。Requestの共通predicateは既存awop-09-21-c2-request-plan-control.test.tsとawop-09-21-c16-plan-route.test.tsを使い、不正なALLOWED identityがreadではfalse、mutationでは拒否される未保護ケースだけ補う。
- 報告（未検証）: 【検証設計・境界経路】Transportに後続変更を入れる場合はtests/unit/awop-05-11-c1-task-transport.test.tsのHTTP分類・JSONB digest・receipt改変拒否、tests/integration/awop-04-13-result-continuation.test.ts:386の期限切れ停止／完全一致再送と:431以降のHuman Gate／Checkpointを優先する。Requestの復旧はawop-09-21-c14/conversation-delivery.test.ts:984、request-intake-conversation.test.ts:1649以降がrollback後再送、同じ保存メッセージの並行retry、Session変更、権限・世代失効を観測している。実装後はpackage.jsonの対象型検査・対象test・lint・git diff --check、統合時npm run checkと必要DB Gateを選ぶ。通常checkはDB無効で、現在CIではCancel C0／C14がPR critical gate、Intakeはworkflow_dispatchの専用gateなのでskipを成功と扱わない。
- 報告（未検証）: 【発見した不具合候補・別変更】request-plan-control.ts:790のplanMatchesProposalはdependsOnTaskIdsを比較せず、:1823以降のworkflowSourceなしのlocal／既存Plan再送でRepository.create前にREPLAYを返す。明示Task IDを持つ同一Plan提案で依存関係だけを変更すると、同一性確認を通る静的経路がある。persistence/task-plan-repository-storage.ts:963以降には依存比較があるが、この早期returnでは到達しない。新しいworkflowSource付き承認経路とは区別し、別の再現テスト・仕様確認を伴う修正として扱う。今回の純粋refactorには含めない。
- 報告（未検証）: 【検証上の注意・未確認】古いDBテストには現行実装との静的不一致がある。awop-06-06-waiting-lease-release.test.ts:1231は停止証明なしWAITING Resultの保存を期待するが、task-transport.ts:2748付近は拒否する。awop-05-11-c1-task-transport.test.ts:815付近のtext/plain Artifact成功期待も、task-transport.ts:1396のapplication/json条件と一致しない。実行結果は未確認であり、既存テスト全体をそのまま有効な成功証拠とはしない。Phase3A/Bの詳細計画本文・正式Ticketは未提示のため、本提案は契約の目標と指定read_scope内の証拠に限定する。

## Follow-up

- 実装時はCancelのエラー変換集約を最初の独立変更とし、Request認可照合の共通化と分けてレビュー可能にする。
- Plan再送の依存関係照合と古いDBテストの不一致は、挙動維持refactorとは別に確認する。
