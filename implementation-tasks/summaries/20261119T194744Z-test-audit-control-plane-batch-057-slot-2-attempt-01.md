# test-audit-control-plane-batch-057 実行Summary

- Task: test-audit-control-plane-batch-057
- Worker: slot-2
- Attempt: 6cba99c4-705e-4e2c-87e1-bd1323993646
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:47:44.848Z

## 実行結果

静的調査で14宣言・実行時登録14ケースを分類した。主分類はA 13、U 1、B/C/D/E/F 0。実行状況は価値と別軸で、Aのうち10件とUの1件は現在のCIで実行されないD相当。ループはテスト登録ではなく各テスト内の入力反復。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的読取: 対象3ファイル、package.json、CI workflow、compiled-test runner・tsconfig、該当要件: 14 test()宣言と各内部ループを確認。実行・変更・外部接続なし。

## Findings

- 報告（未検証）: 対象要件: spec/requirements/06-task-assignment.md:31-37、:47はACTIVEなAdmin/Memberへの割当、未送信受領の解除、競合時の排他、Membership・Session・Versionの再確認とAudit、Viewerの禁止を規定する。以下のAは主張された振る舞いの価値に基づき、全リポジトリで他の同等テストが存在しないと断定するものではない。
- 報告（未検証）: tests/task-assignment/manual-assignment.test.ts:38 A — member can assign and clear a task; stale writes leave assignment and audit intact: 初期候補・編集可否、別人割当、旧versionでの競合拒否、audit件数維持、最新versionで解除を確認。
- 報告（未検証）: tests/task-assignment/manual-assignment.test.ts:58 A — viewer, removed member, foreign assignee and revoked session cannot mutate: viewer拒否、別Project外の割当先拒否、LEFT membershipとREVOKED sessionの拒否、auditゼロ・version不変を確認。
- 報告（未検証）: tests/task-assignment/manual-assignment.test.ts:78 A — two concurrent reassignment writes admit only one version: 同versionの同時変更で成功1件、audit1件を実DBで確認。失敗側の具体的エラーコードは検証しない。
- 報告（未検証）: tests/task-assignment/manual-assignment.test.ts:111 A — unstarted receipt is atomically released and old command can no longer dispatch: 割当変更後READY、claim取消、lease/reservation解放、execution/outbox無効化、元queue順、履歴・auditを実DBで検証。実際のdispatch呼出し自体は検証せずoutbox状態を観測。
- 報告（未検証）: tests/task-assignment/manual-assignment.test.ts:132 A — unstarted Workflow receipt returns to READY with its stage cleared: WorkflowのREADY復帰・stage消去・新担当、execution/outbox無効化、queue順、旧version拒否を確認。:111とはWorkflow stageの入力・観測が異なる。
- 報告（未検証）: tests/task-assignment/manual-assignment.test.ts:147 A — unstarted EXPLORE receipt can be released: EXPLORE/EXPLORINGの受領解除とstage消去を確認。:132のIMPLEMENTINGとはtaskKindとstageが異なる。
- 報告（未検証）: tests/task-assignment/manual-assignment.test.ts:157 A — inconsistent or advanced Workflow stages cannot be reassigned: 1登録内で(taskStage, executionStage)=(IMPLEMENTING,null),(null,IMPLEMENTING),(EXPLORING,EXPLORING),(VERIFYING,VERIFYING)を反復し、各々canEdit=false・ALREADY_STARTED、最後にoutbox PENDING・auditゼロを確認。独立登録4件ではない。
- 報告（未検証）: tests/task-assignment/manual-assignment.test.ts:170 A — sent instruction or running execution keeps original receipt and assignment: SENT指示またはRUNNING executionで変更を拒否し、元assignee・ACTIVE claim・auditゼロを確認。
- 報告（未検証）: tests/task-assignment/manual-assignment.test.ts:184 A — dispatch and assignment compete atomically for the pending instruction: DBの条件付きoutbox更新と割当の競合で、一方の成功に対応するcommand・claim・assignee状態と失敗時auditを確認。dispatchは実dispatchサービスでなく直接DB更新。
- 報告（未検証）: tests/task-assignment/manual-assignment.test.ts:206 A — audit failure rolls back assignee and every receipt release: 無効なaudit actorによる失敗後、assignee/version/stage、claim、lease、reservation、execution、outbox、queue、履歴のrollbackを実DBで確認。
- 報告（未検証）: tests/task-assignment/route.test.ts:26 A — assignment POST binds actor and project to authenticated server context: 200・no-storeと、認証sessionとserver project contextから構成されるmutation引数を確認。
- 報告（未検証）: tests/task-assignment/route.test.ts:33 A — CSRF, unauthenticated session and malformed/actor override bodies never mutate: CSRF欠落403、anonymous 404、3種類のbodyが400、全mutationゼロ。body入力はexpectedVersion=-1、assigneeUserId欠落、actorUserId上書きの3件を1登録内で反復。
- 報告（未検証）: tests/task-assignment/route.test.ts:43 A — assignment rejection codes retain their HTTP status and unknown throws fail closed: POSTに対しFORBIDDEN→403、NOT_FOUND→404、INVALID/INVALID_ASSIGNEE→400、CONFLICT/ALREADY_STARTED→409、UNAVAILABLE→503と各error body、例外時503・汎用errorを確認。7入力は1登録内ループで、read mockも定義されるがGETは呼ばない。
- 報告（未検証）: tests/unit/application-session-runtime.test.ts:139 U — composes the injected Prisma client and auth dependencies: sessionとOAuth stateの発行で注入clientの行数、HMAC environment/purpose、idle expiry・OAuth TTL、key利用を確認し、freezeと発行前key未解決も検証。認証compositionの意味ある検出と内部freeze詳細が混在し、同一境界を検出する代替と独自性を十分に確定できない。
- 報告（未検証）: CI実行の重なり: tsconfig.control-plane-tests.json:61はtask-assignmentの両ファイルを含み、scripts/quality/run-compiled-tests.ts:44-60,:119-125がcompiled .test.jsを探索・起動。通常CIは.github/workflows/ci.yml:33-39でRUN_DATABASE_INTEGRATION=0を設定するのでmanual-assignmentの10件は各{skip: !enabled}によりskip。workflowとdatabase gate登録にこのファイルへの指定は見当たらず、手動dispatchのDB matrixも対象外。明示的にRUN_DATABASE_INTEGRATION=1かつ専用loopback test DBで別途実行することは可能。よってCI上D相当10件であると同時に価値はA。
- 報告（未検証）: route.test.tsの3件は同じ通常CIのcompiled test経路に含まれskip条件なし。application-session-runtime.test.tsは通常の3 compiled targetのtsconfigに含まれず、参照検索でもtest importは見当たらないため現CIの実行対象外でD相当だが、docs/validation/security-recovery-local.md:10-16には過去の明示的なsource実行記録がある。これは今回の実行結果ではない。
- 報告（未検証）: B/Eの代替テストやFの到達不能性は同一入力境界・観測・故障を確認できなかったため主張しない。CI停止のD判定は静的設定に基づくもので実行ログによる検証ではない。Baselineは依頼に記載の926772ffe2e8b13644de942190671860012db6c7、冒頭のgit statusに同一短縮HEADが示されているが、現在のHEADを別途検証していない。

## Follow-up

- なし
