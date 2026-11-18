# runner-boundary-decision-inventory-20261116 実行Summary

- Task: runner-boundary-decision-inventory-20261116
- Worker: slot-2
- Attempt: f3be2d8c-73d1-4c2d-adec-5f4146bfc88a
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-16T13:10:12.930Z

## 実行結果

指定された5ファイルを読み取り専用で調査した。以下は独立した判断が同じ条件に含まれる整理候補であり、不具合や仕様変更の提案ではない。分割する場合も、評価順、短絡、既存の結果と復旧動作を維持する必要がある。

## 変更Path

- なし

## 検証

- 指定5ファイルと対象ディレクトリのガイダンスを読み取り、条件式と周辺の実行経路を確認: 完了。契約に従いテスト、実装、外部接続は行っていない。

## Findings

- 報告（未検証）: 候補: src/repository/manual-integration-verification.ts:1067 parsePullRequest は、PR番号、base branch、MERGED状態をこの順にOR評価し、いずれも TARGET_NOT_INTEGRATED にする。識別・対象branch・状態を分ける場合も、後続URL検証より先に同じ待機理由を返すこと。
- 報告（未検証）: 候補: src/repository/manual-integration-verification.ts:1088 verifyManualIntegration は、repository ID不一致、base branch不一致を順に評価し同じ REPOSITORY_MISMATCH にする。また1109行はPR読取機能の不在とPR番号不在を順に評価し REMOTE_STATE_UNKNOWN にする。いずれも後続のGit操作を開始しない順序と返却値を保持すること。
- 報告（未検証）: 候補: src/transport/task-transport-http.ts:349 contextForSession はrunner IDのparse・比較後にrestore generationのparse・比較を行い、いずれも失敗時undefinedを返す。先行不一致時は後者を評価しない。接続時の1225行はsession ID、generation、対応schema versionを順に評価する。claim時の1287行はsession、runner、generationを順に評価し、失敗時にchannelを閉じる。同じエラー分類、短絡、closeを維持すること。
- 報告（未検証）: 候補: src/transport/task-transport-http.ts:967 createRunnerTaskTransportHttpClient 内の登録状態検証（1002行）は、状態不在、runner ID、server origin、指定時のgenerationを順に評価し STALE_SESSION を返す。1183行のclaim loop bindingでもcontext不在、runner、session、generationを順に検証する。不在時の後続参照回避と同じ失敗結果を維持すること。
- 報告（未検証）: 候補: src/transport/task-transport-http.ts:867 createRunnerTaskClaimLoop のrecoverはreconnect結果の安全性を確認してからcurrent sessionの安全性を評価する。928行はclaimエラーがsession関連か、現在sessionが不正かを順に判定してRECOVER/POLLを選ぶ。reconnectやsession参照の順序、abortの先行判定と再試行動作を変えないこと。
- 報告（未検証）: 候補: src/transport/task-transport-http.ts:520 commandForIngress のreviewSnapshot条件（565行）は、snapshotの存在を前提にtask kind、command、snapshot IDの妥当性を順に確認する。644行のsafeResult（715行）はintegration confirmationの存在を前提に許可とparse結果を順に確認する。存在しない場合の許容と、既存のINVALID_RESPONSEを保持すること。
- 報告（未検証）: 候補: src/execution/runner-task-ingress-durable.ts:214 parseDurableTaskExecutionResult のintegrationConfirmation検証（317行）は、EXECUTE action、command上の確認指定、COMPLETED状態、未開始を順に要求する。workflow検証（335行以降）はactionとworkflow指定、さらに開始状態と結果状態を検証し、結果不在時にも別条件を課す。分割しても同じ順番でundefinedを返し、parseWorkflowResultの実行位置と不在時の扱いを保持すること。
- 報告（未検証）: 候補: src/execution/runner-task-ingress-durable.ts:413 isProviderPermissionRevocationResult はstarted、authorization-denied理由、INTERRUPTEDまたはRELEASE_BLOCKER状態を順に評価する。replay拒否の判定に用いる複合条件であり、開始済み・理由・状態のいずれの組合せも変更しないこと。
- 報告（未検証）: 候補: src/security/vm-task-os-boundary.ts:566 matchesVmHostProtocol はprotocol version、fixture identity、measurementを順に評価する。810行のparseNativeWorkerEventFrameはrecord形状、完全なkey集合、protocol、task subjectを順に評価する。1170行のsubscribeTaskWorkerEventsはchild stateの存在、measurement、subjectを順に検証し、不正時にはlistenerにundefinedを通知する。各短絡と通知を維持すること。
- 報告（未検証）: 候補: src/security/vm-task-os-boundary.ts:717 isValidNativeHostTaskRequest は形状とprotocol versionから始まり、fixture・run/nonce/task/worktree/binding識別子、path、commandと引数、timeout、共有role、network数を順に評価する。複数の境界判断が一つの述語にあるため、分割するなら型・形状確認を参照やfilesystem検証より先に置き、同じ短絡とboolean結果を保つこと。
- 報告（未検証）: 候補: src/security/vm-task-os-boundary.ts:1443 start はisolation objectの一致、許可command、task IDとworktree IDの存在を順に検証する。同じ例外を返すこと、先行するpolicy/host検証と後続binding/path検証の順序を保持すること。
- 報告（未検証）: 候補: src/security/vm-task-os-boundary.ts:1574 readTaskResult はhost結果の存在、解釈可能なoutcome、resource releaseの確認を順に組み合わせる。1603行の判定はRELEASE/RETAINを選び、1619行以降は未検証結果とrelease不成立を区別してblocked・retained resourcesや返却証拠を決める。整理時はrelease操作、記録、resource保持、および失敗結果の区別を変えないこと。
- 報告（未検証）: 候補: src/finalizer/git-finalizer.ts:737 successfulPredecessor はjournal recordのoperation kind、成功状態、result存在を順に確認し、その後candidateの存在、operation、identityを順に確認する。各失敗ではcontinueし、成功記録のparseとcompletion検証を通過した場合だけ後続操作を許す。この順序と権限条件を維持すること。
- 報告（未検証）: 候補: src/finalizer/git-finalizer.ts:587 pullRequestIsAcceptable はOPEN状態、draft状態、URLの安全性を順に確認する。draftPrの1069・1087行では一致件数が1件のときだけこの述語を評価する。作成失敗後と成功後では不成立時の理由が異なるため、各経路の分類と外部操作の再実行禁止を維持すること。
- 報告（未検証）: 候補: src/finalizer/git-finalizer.ts:967 draftPr の1003行はremote branchがUNKNOWNか、mutation禁止の復旧経路かを順に評価し、REMOTE_STATE_UNKNOWNまたはPRECONDITION_UNMETを選ぶ。1155行のexecuteでは1218行でreconciled journal状態とresult状態を順に確認して保存済み結果を選ぶ。復旧時にmutationを許可せず、既存の返却結果とjournal処理を維持すること。
- 報告（未検証）: 候補: src/finalizer/git-finalizer.ts:1249 pendingCommands はoperation kind、未通知状態、terminal状態を順に絞り込む。recordからcommandを読むのは全条件通過後である。通知候補の集合と評価順を維持すること。
- 報告（未検証）: 一体の検証として扱える例: manual-integration-verification.ts:597 isSafeGitPathの各条件は単一の安全な相対Git pathを定義し、1191行のdigest比較は同じcontent proofの一致確認である。task-transport-http.ts:531のrepository ID型検証と一致確認は安全に対象IDを比較する一連の検証である。
- 報告（未検証）: 一体の検証として扱える例: runner-task-ingress-durable.ts:220のrecord形状と許可key確認は安全な結果recordの検証である。vm-task-os-boundary.ts:555 matchesVmTaskSubjectの各ID比較は同じVM task subjectの照合であり、git-finalizer.ts:579 matchingPullRequestsのhead/base/commit比較は対象PRを特定する一組のキーである。構成要素の数だけを理由に分割する必要はない。

## Follow-up

- なし
