# test-audit-control-plane-batch-143 実行Summary

- Task: test-audit-control-plane-batch-143
- Worker: slot-2
- Attempt: 8c02bbbc-574d-413c-a96f-d1966f1ab5ef
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:01:09.864Z

## 実行結果

静的監査: 3ファイルの test 宣言14件、想定登録数14件を分類。A 11件、U 3件、B/C/D/E/F 各0件。ループはすべてテスト本体内の反復であり、追加のテスト登録ではない。実行や外部接続はしていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象3ファイル、package.json、CI workflow、test runner、tsconfig、関連要件と代替候補: 14宣言、14想定ランタイム登録を確認。テストの実行、CI結果の取得、作業ツリー差分比較は未実施。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:33-39 の通常 check は package.json:51-53 の build と test:run:regular を呼び、tsconfig.control-plane-tests.json:69 が対象3ファイルを含む。scripts/quality/run-compiled-tests.ts:44-60,98-125 はコンパイル済み .test.js を収集して Node test runner に渡す。database-gate-test-paths.ts:11-13,126-153 の除外は integration に限定され、対象 unit は除外されない。CI が実際に到達・成功したかは未確認。実行状態と検出価値は重複し得るため、CI経路上の実行可能性と A–F/U の価値分類を別に扱う。
- 報告（未検証）: tests/unit/awop-09-19-c8-personal-runner-contract.test.ts:123 A — GET 200、no-store、全公開 projection、read への認証ユーザー ownerUserId 引渡しを検査。モックには他人の Runner がなく、他人の行の実DB除外まで実証しない。
- 報告（未検証）: tests/unit/awop-09-19-c8-personal-runner-contract.test.ts:167 A — 未認証と認可拒否で403かつreadなし、予期しないqueryで400かつ認可なし。認証・認可境界と入力拒否を一つの登録で確認。
- 報告（未検証）: tests/unit/awop-09-19-c8-personal-runner-contract.test.ts:197 A — 所有Runner空一覧を available/items=[]/reason=null として返し、unavailableと区別する公開契約。
- 報告（未検証）: tests/unit/awop-09-19-c8-personal-runner-contract.test.ts:217 A — 1登録内で15 tupleを反復し、それぞれ CONNECTED と NOT_CONNECTED の2項目を同時に検査。200は (OFFLINE,true,RECONNECT_REQUIRED)、(AVAILABLE,false,null)、(PAUSED,false,null)。503は (OFFLINE,false,null)、(OFFLINE,false,RECONNECT_REQUIRED)、(OFFLINE,true,null)、(AVAILABLE,true,RECONNECT_REQUIRED)、(AVAILABLE,true,null)、(AVAILABLE,false,RECONNECT_REQUIRED)、(PAUSED,true,RECONNECT_REQUIRED)、(PAUSED,true,null)、(PAUSED,false,RECONNECT_REQUIRED)、(UNKNOWN,false,null)、(AVAILABLE,0,null)、(OFFLINE,true,UNKNOWN)。成功時の全bodyと失敗時の SETTINGS_UNAVAILABLE を検査。
- 報告（未検証）: tests/unit/awop-09-19-c8-personal-runner-contract.test.ts:252 U — 非plain recordと optional CLI、freeze、厳密な項目受理を同時に検査。1登録内の拒否patchは runnerId=unsafe/id、displayName=unsafe/name、reconnectStatus=undefined、projectConnection=UNKNOWN、extra=true、cliAvailability=[] の6種、別にforeign projectを拒否。tests/unit/awop-09-21-c12-d2/cli-availability.test.ts:251-278 はCLI projectionとextra fieldを重複検査するが、全入力・結果は一致せず、freeze等の私的詳細と公開安全境界を一括削除できる証拠は不足。
- 報告（未検証）: tests/unit/awop-09-19-c8-personal-runner-contract.test.ts:281 A — 不正な外部配布URLを含むread modelに対するGET 503と公開エラーを検査。tests/unit/awop-05-10-r6-c2-download-response-serialization.test.ts:60-75 は同種URLのserializer例外を確認するが、HTTP 503変換は確認しないため B としない。
- 報告（未検証）: tests/unit/awop-09-19-c8-personal-runner-contract.test.ts:306 A — repositoryがownerUserIdと非REVOKED条件を実際のqueryへ渡し、ACTIVE/REVOKED bindingをCONNECTED/NOT_CONNECTEDに投影する。query順序やselectの厳密一致も含むが、owner境界の重要部分を含む。Prismaモックであり実DBのフィルタ実行は未検証。
- 報告（未検証）: tests/unit/awop-09-21-c1-fixed-role-auth.test.ts:40 U — Admin/Member/ViewerのREQUEST_CREATE・TASK_PLAN_REVIEW固定値、REQUEST_CREATOR受理、VIEWER/TASK_PLANNERの追加Role拒否を検査。requirements/09-interface-and-artifacts.md:71 は作成・計画見直し専用Roleを割り当てないと規定し、REQUEST_CREATOR受理との現行互換性・動的参照の扱いを確認する必要があるため、テスト全体をAやFに断定しない。
- 報告（未検証）: tests/unit/awop-09-21-c1-fixed-role-auth.test.ts:52 U — permission編集とTASK_PLANNERの400・mutation非呼出し、およびREQUEST_CREATOR追加Role操作の200と応答を検査。前項と同じ仕様上の疑義が成功系に及ぶ。認可は依存モックであり、正当なRole変更者の認可を実証するテストではない。
- 報告（未検証）: tests/unit/awop-09-21-c1-fixed-role-auth.test.ts:138 A — mutationのINVALID_INPUTをHTTP 400/ROLE_PERMISSION_REQUEST_INVALIDへ変換する公開API結果。
- 報告（未検証）: tests/unit/awop-09-21-c1-fixed-role-auth.test.ts:153 A — 1登録内で3 failureを反復: 入力エラー風codeを持つthrow、通常Error、code getterがthrowするobject。各mutation 1回と503/ROLE_PERMISSION_UNAVAILABLEを検査し、内部エラー情報を公開しない。
- 報告（未検証）: tests/unit/awop-09-21-c10-control-provider-policy.test.ts:36 A — 1登録内で cliAuthenticated、taskAuthorized、runnerBindingMatches、repositoryBindingMatches を各falseにし、対応するDENIED reasonを個別に照合。requirements/09-interface-and-artifacts.md:154 と独立した認可境界に対応する。
- 報告（未検証）: tests/unit/awop-09-21-c10-control-provider-policy.test.ts:72 A — メモリDBモックを用いてProvider/Adapter、owner、project、policy version、timestampの監査記録と同一入力再実行時の同一結果・1行を検査。実DBの一意制約や競合は検証しない。
- 報告（未検証）: tests/unit/awop-09-21-c10-control-provider-policy.test.ts:104 A — 同一executionで providerId を codex から claude に変更すると競合エラーになることを検査。tests/integration/awop-09-21-c10/control-provider-policy.test.ts:426-485 は実DBでも同じ変更を検査するが databaseIntegrationAvailable によりskipされ得るため、通常CIで安定して同じ境界を代替する証拠としては扱わない。
- 報告（未検証）: 要件照合: requirements/09-interface-and-artifacts.md:154,162 はCLI認証・Task権限・Runner/Repository Bindingおよび実Provider/Adapter記録を要求。requirements/13-decisions.md:61 はViewerによる作成等の禁止を規定。U は削除推奨ではなく追加調査待ち。B/Eには同一入力境界・結果・故障を検出する安定した代替の根拠が必要であり、今回は割当なし。
- 報告（未検証）: 基準: .git/HEAD と refs/heads/develop の静的読取では HEAD は指定された 926772ffe2e8b13644de942190671860012db6c7。一方、作業ツリーの各ファイルがHEADと一致するかは比較していない。

## Follow-up

- REQUEST_CREATORの現行互換・動的参照と正式Ticket/仕様の関係を確認し、c1:40・52を再分類する。
- serializerのfreeze等の内部保証と安全な応答検証を分けて評価し、c8:252の部分重複・削減可能性を確認する。
