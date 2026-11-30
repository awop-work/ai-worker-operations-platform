# decision-review-runner-composition-selection 実行Summary

- Task: decision-review-runner-composition-selection
- Worker: slot-2
- Attempt: 09befdb6-6a54-4f17-a4f0-109861602faa
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-10-26T07:46:24.455Z

## 実行結果

指定範囲の静的調査を完了。最小修正案、維持すべき境界差、既存テストと不足ケースを記録した。変更・実行検証・機能受入は行っていない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/runtime/main.ts src/runtime/remote-cancel-production-host.ts src/runtime/cli-adapters/local-cli-adapter.ts: 3ファイルとも契約記載のseeded SHA256と一致。調査終了時も一致。
- rg -n 'stopRequested' src tests --glob '*.ts': 型宣言1件、初期化2件、代入2件のみ。読取なし。
- package.json、.github/workflows/ci.yml、対象Source/Test本文の静的読取: UnitとIntegrationの収集範囲を確認。契約に従いtests・typecheck・buildは未実行。

## Findings

- 報告（未検証）: 【installed選択：既存owner内の局所改善案】src/runtime/remote-cancel-production-host.ts:824以降の選択全体を通読。変更候補は同関数内の非公開union（supplied-host／factory／components〔supplied/default transport〕／disabled）一つ。公開option型・wrapper・他ownerはKEEP。taskHostとserviceのprovider/options/context/sinkはundefinedだけfallback、両方指定は参照同一なら許可、別参照なら拒否。Ownerはprovider文字列とrecordを受理するが、availability判定は生の文字列だけ。recordの正規化で報告対象を増やさない。
  維持する順序：CLI選択曖昧→CLI設定曖昧→spec context曖昧→sink曖昧→Supervisor競合→provider不在→diagnostics/Owner adapter生成→availability wrapper→context型→sink型→spec wrapper→transport/journal/factory読取→default用credential不在→supplied host不正/競合→factory+components競合→components不足→factory呼出/shape→default HTTP→Host生成。対応箇所は同ファイル:848/855/862/871/880/887/894/913/953/967/973/979/991/1002/1016/1024/1030/1041/1065/1084。getterの評価回数・位置を保持し、一括destructureしない。factoryのcatchは呼出だけで、戻り値getterの例外まで包まない。
  Hostはshape確認のみで新しいSession同一性検査を足さない。factoryは同じtransport Session/registrationを受け、生成Hostも同Session。defaultだけcredential factory必須。journal単独は不足、Host/factory/components全不在はdisabled。valid context/sinkだけは有効化しない。既存の診断/wrapper生成を遅延化し直さず、factory/HTTP/Journalを非選択枝で生成しない。
  参照owner：src/runtime/runner-conversation-production-host.ts:131、src/runtime/cli-adapters/runner-owner-cli-composition.ts:96、src/runtime/cli-adapters/cli-availability-report.ts:314、src/runtime/specification-intent-conversation.ts:62、src/transport/conversation-transport-http.ts:331。
  既存検証：tests/integration/awop-09-21-c3-runner-conversation.test.ts:655/976（factory/default）、tests/integration/awop-09-21-c11/runner-owner-cli-composition.test.ts:61（components/両CLI）、tests/unit/awop-09-21-c3-runner-conversation-host.test.ts:122/150/212（Host/Journal）、tests/unit/awop-09-21-c11/runner-owner-cli-composition.test.ts:84/100/205（選択・拒否・accessor）、tests/unit/awop-09-21-c12/cli-availability-report.test.ts:158/279、tests/integration/awop-09-21-c12/cli-availability-report.test.ts:136、tests/integration/awop-09-21-c13/specification-intent-conversation.test.ts:71。installed公開入口のHost/factory/components競合、同一参照、disabled直接assert、getter/多重不正優先順位は未保護。既存installed testにこれらだけ補う。新規policyは不要。
- 報告（未検証）: 【shell Session：境界差はKEEP】src/runtime/main.ts:264/1034/1101/1116/1158/1216、src/runtime/cli-task-transport.ts:141/242/352/509、src/runtime/cli-task-coordinator.ts:306/540/551を照合。taskSessionはunknown。CoordinatorはtaskSession ?? restoredSession ?? conversationHost.conversation、HTTPはtaskSession !== undefinedならその値、次にnon-null restored、次にconversation、最後にsession option省略。省略/undefinedは同じ選択だが、nullはCoordinatorではfallback、HTTPでは明示null。HTTP constructorはnullをobjectとして通し、操作時のregistration確認後にSTALE_SESSIONとなる。primitiveはHTTP constructorでconfiguration error、shellはそれを捕捉して遅延throwするportsへ置換する。object/array/functionはconstructorを通り、実Session検証は操作時。invalidをundefinedへ変換するとephemeral接続になり、現行と異なる。
  live sourceは参照のまま渡し、選択時にcurrentSession/functionを評価しない。restoredはstate.load後のSession、conversationはSupervisor source。HTTP/CoordinatorのparserもKEEP（currentSession:null時のfallback、protocol検査が異なる）。HTTPだけ省略時に操作ごとephemeral接続。受領成功後、CoordinatorとcoordinatorSessionがともにundefinedならResult identityと再読したregistration generationからCoordinatorを作りbind/persistする。
  順序はlocal/bridge早期return→client等の準備→parse→必要なstate選択/load〔失敗は安全なexit〕→Coordinator候補選択→HTTP constructor〔claim/read双方未注入かつtask/task-read/task-answer時だけ〕→Coordinator選択/必要時生成→restore→操作。default stateはtask/finalize/answer/statusでstore不在時だけ、明示stateは常にload。Coordinator constructorはSessionを検証せず、restore/bind/操作で検証する。新しい共通早期validateは不可。
  最小案はmain.ts内の境界別typed selection。単一unknown値への統合は見送る。共有するならCoordinator用とHTTP用の判定を分け、元の二地点で遅延評価し、getterの位置/回数とtry/catchを保存する。
  既存検証：tests/unit/awop-09-22-c2-runner-cli-claim.test.ts:231/287/312（live/stale/ephemeral）、tests/unit/awop-09-22-c2-runner-cli-task-read.test.ts:278/320、tests/unit/awop-09-22-c5-d3/task-decision-answer.test.ts:334、tests/integration/awop-09-22-c2-runner-cli-claim.test.ts:81、tests/integration/awop-09-22-c2-runner-cli-task-read.test.ts:303、tests/integration/awop-09-22-c3-runner-cli-coordinator.test.ts:263/799（受領後生成/restore）、tests/integration/awop-09-21-c3-runner-conversation.test.ts:508（conversation共有）。shellのnull/primitive/explicit undefined、候補競合、getter時点とSession検証優先順位の直接caseは不足。上記shell/clientの既存testだけにcharacterizationを補う。nullをfallbackへ統一する要件根拠は確認できず、現行差を欠陥と断定しない。
- 報告（未検証）: 【削除可能なwrite-only state／KEEP範囲】src/runtime/cli-adapters/local-cli-adapter.tsのstopRequestedは、src/testsの参照検索で型宣言:86、初期化:816/867、代入:848/888の5件だけ。読取なし。削除案はこのmember、2初期値、2代入だけ。停止の意味を担うAbortController.abort、SIGTERM、settled待機、inspectのtimeout/listener/finally、activeの排他制御はKEEP。
  変更不要の公開Testはtests/unit/awop-09-21-c11-d0/cli-adapters.test.ts:165「stop aborts the child process…」（handle.stop、子終了、SAFE_STOPPED）、:245「inspection stop cancels pending auth…」（adapter.stop、重複拒否、遅延成功無視、再inspect）、:282「inspection cancellation terminates its process group」（Group停止）。tests/integration/awop-09-21-c11-d0/cli-adapters.test.ts:79の実行/replayも既存のまま。新しい内部field依存Testは不要。
  全提案の根拠はspecのrequirements/05-local-runner.md §8.6/8.7とC3/C11/C12/C13、CLI C2/C3の正式Ticket。後続検証はtypecheck、各finding記載の既存対象Unit/Integrationと追加境界case、diff --check。package.json:15ではnpm testはUnitのみだが、.github/workflows/ci.yml:105はtest:integration:compiledを実行し、列挙した1階層下Integrationも収集する。今回の完了は読取調査だけで、実行成功・機能受入は主張しない。

## Follow-up

- なし
