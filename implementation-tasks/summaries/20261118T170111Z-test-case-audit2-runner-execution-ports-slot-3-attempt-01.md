# test-case-audit2-runner-execution-ports 実行Summary

- Task: test-case-audit2-runner-execution-ports
- Worker: slot-3
- Attempt: 9e2d1031-5190-4362-b34d-d862366e5bba
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-18T17:01:11.576Z

## 実行結果

固定コミット 8b19f239580201c5b686fb65d7850c9439cbde6f の指定9宣言を判定した。8件は残し、1件は必要な検証を既存ケースに統合した後に削除可能と判断した。実行やファイル変更は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-05-05-transport-session/rotation-recovery.test.ts|18|残す|更新成功時に復旧用handleと要求IDを記録する際、Credentialやmetadataがjournalに混入すると秘密情報が漏れる。CURRENT応答の記録と非秘密性を同時に検証する。|src/transport/transport-session-authority.ts:533、src/transport/transport-session-authority.ts:758、requirements/05-local-runner.md:46、requirements/10-deployment-and-quality.md:99: 確認済み
- CASE|tests/unit/awop-05-05-transport-session/rotation-recovery.test.ts|62|残す|更新検証時にProject権限を喪失した場合、終端応答をCURRENTとして扱うかrotationを作成すると、失効後の更新処理や復旧状態が誤る。|src/transport/transport-session-authority.ts:742、src/transport/transport-session-authority.ts:747、requirements/05-local-runner.md:48: 確認済み
- CASE|tests/unit/awop-05-05-transport-session/rotation-recovery.test.ts|75|残す|PREPARED状態で保存済み値に応じてFinalizeまたはAbortする復旧時、journalの再読込や終端処理が壊れると更新が未解決になる。このテストは呼び出しを手動で選ぶため、Lifecycleによる分岐自体の検証ではない。|src/transport/transport-session-authority.ts:663、src/transport/transport-session-authority.ts:791、src/transport/transport-session-authority.ts:808、tests/unit/awop-05-03-credential-lifecycle/rotation-lifecycle.test.ts:609: 確認済み
- CASE|tests/unit/awop-05-05-transport-session/rotation-recovery.test.ts|159|残す|PENDING_FINALIZE復旧時にAbortを送る、またはResolveを重複送信すると、保存済み交換Credentialの終端処理が不正になる。Lifecycle側のfake authorityによる確認はadapterのphase制限や送信回数を代替しない。|src/transport/transport-session-authority.ts:703、src/transport/transport-session-authority.ts:808、src/transport/transport-session-authority.ts:825、tests/unit/awop-05-03-credential-lifecycle/pending-rotation-recovery.test.ts:102: 確認済み
- CASE|tests/unit/awop-05-05-transport-session/rotation-recovery.test.ts|206|残す|既にPENDING_FINALIZEのjournalに古いPREPARED応答が到着すると、phaseが後退してAbort可能になる危険がある。159行のケースは後退する応答を試さない。|src/transport/transport-session-authority.ts:546、src/transport/transport-session-authority.ts:733、tests/unit/awop-05-05-transport-session/rotation-recovery.test.ts:159: 確認済み
- CASE|tests/unit/awop-05-05-transport-session/rotation-recovery.test.ts|233|統合後削除可|期限切れ・欠損・権限喪失時のResolve選択はLifecycle側で検証済みだが、このテスト自体は期限を評価せず手動でResolveを呼ぶ。削除前に159行のadapterケースへCredentialなしのinspectとREVOKED応答それぞれでhandle・phaseが保持されResolve送信とRESOLVED記録が成立する検証を移す。|tests/unit/awop-05-03-credential-lifecycle/rotation-lifecycle.test.ts:609、tests/unit/awop-05-03-credential-lifecycle/pending-rotation-recovery.test.ts:102、tests/unit/awop-05-03-credential-lifecycle/pending-rotation-recovery.test.ts:119、src/transport/transport-session-authority.ts:663: 確認済み
- CASE|tests/unit/awop-05-05-transport-session/rotation-recovery.test.ts|306|残す|Finalize成功後のACK紛失時、再試行で同じhandleとrequest IDを使えなければServer側の冪等な復旧ができず、Credential更新が未確定になる。終端記録後の再呼出しが送信されないことも確認する。|src/transport/transport-session-authority.ts:566、src/transport/transport-session-authority.ts:703、src/transport/transport-session-authority.ts:791、requirements/05-local-runner.md:143: 確認済み
- CASE|tests/unit/awop-05-05-transport-session/rotation-recovery.test.ts|353|残す|authority通信が停止した場合、期限内に中断・安全なエラーに変換できなければCredential更新が無期限に待機する。応答前にactive journalを作らないことも検証する。|src/transport/transport-session-authority.ts:573、src/transport/transport-session-authority.ts:594、src/transport/transport-session-authority.ts:745、src/transport/transport-session-authority.ts:758: 確認済み
- CASE|tests/unit/awop-05-05-transport-session/rotation-recovery.test.ts|368|残す|同一Runnerの更新検証が並行・再試行される場合、同時要求の多重送信や再試行時のrequest ID変更により複数rotationや不整合が生じ得る。単発成功を扱う18行のケースでは検出できない。|src/transport/transport-session-authority.ts:739、src/transport/transport-session-authority.ts:743、src/transport/transport-session-authority.ts:767、tests/unit/awop-05-05-transport-session/rotation-recovery.test.ts:18: 確認済み

## Findings

- 報告（未検証）: 指定9行を各1回報告した。対象HEADが指定コミットと一致することを確認した。
- 報告（未検証）: 観察した統合テストはrestore後の再認証経路を扱い、上記rotationのadapter検証の代替ではない: tests/integration/awop-10-05-c0-runner-reauth-credential.test.ts:46。
- 報告（未検証）: 実行経路とテスト本体を静的に照合した。テストは実行していない。

## Follow-up

- なし
