# control-runner-auth-outcome-design-20261105 実行Summary

- Task: control-runner-auth-outcome-design-20261105
- Worker: slot-1
- Attempt: 32861d21-8071-460b-af91-31ef0a2b1cba
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-05T09:27:35.464Z

## 実行結果

認証境界と主要ルートの応答、rollback の反例、段階的な移行案を調査した。Owner 登録の実装本体は宣言された read scope 外のため、credential 発行の注入元と caller-owned transaction の全経路は確定できていない。コード変更、テスト、DB 接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: control-plane: 033f0e0089d495ad2168a0c0b6e4bc529a412bf8; spec: 2584ffb7330d2a5588c901ccf4c5444a4fff5111
- テスト・DB・ブラウザー・統合検証: タスク契約に従い未実行。実 DB の rollback と並行動作は未証明。

## Findings

- 報告（未検証）: 【要件・信頼境界】spec/requirements/05-local-runner.md の 8.1、8.2、8.6 は Credential の Runner・Owner・Server への binding、失効、通信時の最新権限確認、失効・古い Execution の更新拒否、および安全な自己登録解除の再送確認を要求する。src/control-server/runner-transport/runner-authentication.ts:35 は code 付き Error を発行し WeakSet の同一性で識別する。:79 付近の authenticated-principal の private brand は別の信頼境界であり維持する。
- 報告（未検証）: 【認証の観察】runner-authentication.ts:598 の verifyRequest は Credential と Owner を検査し、Session 情報があれば Session、Runner、接続状態、Restore Generation を検査して branded principal を返す。:686 の resolveConnectedPrincipal は server-owned dispatch 向けで、CONNECTED Session と AVAILABLE Runner がなければ null を返す。:713 の connectSession は Runner lock と認証・generation 検査後に既存 Session の close、Runner の PAUSED 化、新 Session の作成を同一 transaction で行う。
- 報告（未検証）: 【HTTP 共通表記】以下の認証拒否の JSON 本文 A は {"error":"RUNNER_AUTHENTICATION_FAILED"}。期待される拒否は明示的な拒否結果または現在の正規発行例外を意味し、任意の throw は成功や認証済み principal に変換しない。
- 報告（未検証）: 【Credential・Session】src/app/api/runner/v1/credentials/route.ts は handleCredentialLifecycle、session/connect/route.ts は connectSession を呼ぶ。正規の認証拒否は 401/A、unavailable および未知・偽装 throw は 503/{"error":"RUNNER_AUTHENTICATION_UNAVAILABLE"}。成功は 200。credentials の Authorization 不在は許容される入力であり、不正形式とは区別する。両 route は body の JSON 読取と依存取得を bearer 検査より先に行う。
- 報告（未検証）: 【自己登録解除】src/app/api/runner/v1/unregister/route-implementation.ts と src/control-server/runner-transport/runner-registration-removal.ts:67 は同一 Serializable transaction で検証、Owner 照合、失効を行う。期待拒否は 401/A、未知・偽装 throw は 503/{"error":"RUNNER_SELF_REVOCATION_UNAVAILABLE"}、成功・安全な再送は 204、入力不正は 400。REVOKED Credential の再送は残存有効 edge の確認に限定する。
- 報告（未検証）: 【Owner 登録】src/app/api/runner/v1/register/route.ts は registration.registerWithCredential を注入 port として呼ぶ。pairing 拒否は 401/{"error":"RUNNER_REGISTRATION_REJECTED"}、再認証要求は 409/{"error":"RUNNER_REGISTRATION_REAUTHENTICATION_REQUIRED"}、未知は 503/{"error":"RUNNER_REGISTRATION_UNAVAILABLE"}。この route は registration の code を直接読むため、偽装された該当 code も現在 401 または 409 になり得る。reauthenticate/route.ts は reauthenticateWithCredential を呼び、正規の pairing 拒否を 401/{"error":"RUNNER_REAUTHENTICATION_REJECTED"}、未知・偽装を 503/{"error":"RUNNER_REAUTHENTICATION_UNAVAILABLE"} にする。registration 本体の src/control-server/persistence/runner-registration は read scope 外なので、issueCredential の正確な注入・transaction と例外変換は未確認。
- 報告（未検証）: 【Conversation】src/app/api/runner/v1/conversation/claim、delivery、send と start・context・results 等の cliIntakeResponse は authentication.verifyRequest と conversationTransport を使用する。期待認証拒否・principal brand 不一致は 401/A。route-support.ts:25 の共通 error mapping は未知を 503/{"error":"REQUEST_CONVERSATION_TRANSPORT_UNAVAILABLE"} にし、既知の業務入力・競合はそれぞれ 400・409。現在は下流が認証失敗 code を偽装して throw しても 401 になり得る。移行後は当該 throw を未知 fallback にする。
- 報告（未検証）: 【Task・command・message】src/app/api/runner/v1/tasks/{claim,read,decision}/route-implementation.ts は個別に型付けされた verifyRequest port と各 task port を使用し、対応する route.ts が production bridge を注入する。期待認証拒否と identity 不一致は 401/A、未知・認証 unavailable はそれぞれ 503/{"error":"RUNNER_CLI_TASK_CLAIM_UNAVAILABLE"}、503/{"error":"RUNNER_CLI_TASK_READ_UNAVAILABLE"}、503/{"error":"RUNNER_CLI_TASK_DECISION_ANSWER_UNAVAILABLE"}。commands/claim と messages は taskTransport を呼び、未知は 503/{"error":"TASK_TRANSPORT_UNAVAILABLE"}。現在これらは例外の code を読むため、偽装認証 code は 401 になり得る。業務上の不正入力・stale 等の既存 400・409 は別途維持する。
- 報告（未検証）: 【Remote cancel】src/app/api/runner/v1/remote-cancel/{claim,results,post-revert-confirmations}/route.ts は verifyRequest と remoteCancel port を使用する。正規の認証拒否は 401/A、未知・偽装認証 throw はそれぞれ 503/{"error":"REMOTE_CANCEL_CLAIM_UNAVAILABLE"}、503/{"error":"REMOTE_CANCEL_RESULT_UNAVAILABLE"}、503/{"error":"REMOTE_CANCEL_POST_REVERT_CONFIRMATION_UNAVAILABLE"}。results の stale は 409、post-revert の既知入力不正は 400。src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:61 の unavailable authentication 実装も port 更新対象。
- 報告（未検証）: 【Finalizer】src/app/api/runner/v1/finalizer/claim/route.ts と delivery/route.ts は verifyRequest、brand・Runner・Session・generation の照合後に finalizerCommandQueue を呼ぶ。期待認証拒否は 401/A、queue 未接続は 503/{"error":"FINALIZER_COMMAND_QUEUE_UNAVAILABLE"}、未知 throw の既定はそれぞれ 400/{"error":"FINALIZER_CLAIM_INVALID"} と 400/{"error":"FINALIZER_DELIVERY_INVALID"}。既知 protocol unavailable などには別の 503 がある。現在偽装認証 code は 401 だが、移行後は上記未知 fallback へ。finalizer/route.ts:216 は同様の認証・identity 確認後に project scope と Finalizer を呼び、認証箇所の未知 throw は外側 catch に伝播し、通常 503/{"error":"FINALIZER_AUTOMATIC_UNAVAILABLE"}。現在の偽装認証 code は 401 から通常 503 に変わる。
- 報告（未検証）: 【Initial Analysis】src/app/api/runner/v1/initial-analysis/{claim,progress,messages}/route.ts は verifyRequest と initialAnalysisTransport の各 port を呼ぶ。期待認証拒否は空本文 401、transport 自体が未接続なら空本文 503。未知 throw は claim が空本文 503、progress と messages が空本文 409。現在は任意の依存から偽装認証 code が throw されると空本文 401 になり得るため、移行後は各既定値へ変わる。src/control-server/runner/initial-analysis-production-transport.ts:71 は resolveConnectedPrincipal がない場合 null とし、currentPrincipal は private brand と現行 Session・generation を再照合する。src/auth/server-runtime-owner.ts:516、:689 に server-owned dispatch の利用がある。
- 報告（未検証）: 【すでに結果型を使う境界】src/control-server/runner-transport/runner-authentication.ts:1126 の verifyDeviceInTransaction は VERIFIED／AUTHENTICATION_FAILED を返し、availability.ts:206 と runner-repository-setup.ts:66 が使用する。src/app/api/runner/v1/availability/route-implementation.ts と repository-bindings/route-implementation.ts は期待認証拒否を 401/A、未知・偽装 throw をそれぞれ 503/RUNNER_AVAILABILITY_UNAVAILABLE、503/RUNNER_REPOSITORY_SETUP_UNAVAILABLE にする。setup は別途 403・404・409 を持つ。
- 報告（未検証）: 【rollback の具体的反例】runner-authentication.ts:1009 の rotation finalize で旧 Credential の REVOKED 更新件数が 1、新 Credential の ACTIVE 更新件数が 0 の場合、callback が認証失敗値を普通に返すと前者だけ commit される。abort も旧 Credential の rotationHandle 更新後に replacement の件数検査を行う。現在は throw により rollback される。issueCredential :523 も再認証時に旧 Credential を失効してから create と envelope 検証を行うため、呼出元 transaction が失敗値を commit してはならない。
- 報告（未検証）: 【提案・最小の安全な第一段階】src/app/api/runner/v1/session/connect/route.ts の bearer 検査だけを明示的な成功／拒否結果にし、現在と同じ body 読取・依存取得後に 401/A を直接返す。connectSession の port、transaction、正規例外処理はこの段階では変えない。対応する route の既存 unit test を更新し、有効 Credential、欠落・不正 bearer、JSON／依存取得の失敗優先順位、偽装 throw の 503 を確認する。この小片だけでは factory は廃止されず、全体移行の完了を意味しない。
- 報告（未検証）: 【後続案】verifyRequest の期待拒否を discriminated union にし、全直接 caller、tasks の個別 injected port、initial-analysis と remote-cancel の production composition、対応する fake を一緒に移行する。成功値は既存 brand を保ち、失敗値を認証済み principal として扱わない。各認証呼出しの throw は code や message を判定せず、その route 固有の未知 fallback へ明示的に送る。これにより下流の業務エラー mapping を維持しつつ偽装認証 code の 401 を変更できる。その後 connectSession と unregister を移し、最後に credential lifecycle・登録 transaction を扱う。
- 報告（未検証）: 【rollback 案と未確定事項】書込み前の期待拒否は transaction 内の明示結果にできる。書込み後の期待拒否は、src/control-server/runner-transport/runner-repository-setup.ts:72 の既存例を参考に SAVEPOINT から ROLLBACK TO SAVEPOINT が成功した後だけ失敗結果を返す案がある。rollback・commit 失敗は未知例外として伝播させ、既存の lock、隔離、CAS、retry を維持する。ただし Prisma／PostgreSQL での実動作と caller-owned transaction の整合は未確認であり、安全性を確約できない。最小の次の確認は専用実 DB で finalize の一方だけ更新成功するケースを作り、応答と両 Credential の状態を transaction 後に検証すること。
- 報告（未検証）: 【後続検証】tests/unit/awop-07-12-r6-runner-authentication.test.ts の fake transaction は callback を直接実行するため rollback を証明しない。fake では成功、期待拒否、未知・偽装 throw、brand・identity 不一致と各 status/body を検査する。tests/integration/awop-07-12-r6-runner-authentication.test.ts、tests/integration/runner-self-revocation.test.ts、tests/integration/runner-registration-removal.test.ts を基点に、rotation finalize・abort、再認証発行途中の失敗、競合、再送、savepoint／commit 失敗を専用実 DB で確認する。Initial Analysis は tests/unit/awop-09-19-c27-initial-analysis-route.test.ts を更新候補とする。型検査・対象 test・lint・git diff --check と必須 DB gate は実装後の grouped checks とする。

## Follow-up

- Owner 登録の完全な注入元と transaction、直接利用者を確定するため、src/control-server/persistence/runner-registration およびその production composition の必要箇所を read scope に追加する。
- 実装段階では、偽装 code に対する既存の 401 から各ルート固有の未知 fallback への変更を回帰テストで明示する。
