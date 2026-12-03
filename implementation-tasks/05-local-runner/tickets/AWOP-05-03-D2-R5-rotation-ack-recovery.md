# AWOP-05-03-D2-R5: rotation ACK境界と再認証状態の回復

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（PRレビュー追補）
- 種別：受入レビュー追補
- 対応要件：`requirements/05-local-runner.md` 8.1、8.4、8.6、`requirements/10-deployment-and-quality.md` 18.3
- 対応AC：AC-17、AC-21、20.1共通安全確認
- 親チケット：AWOP-05-03
- 対象Ticket：AWOP-05-03-D2
- 依存：AWOP-05-03-D2-R4、AWOP-05-05-C0のrotation ACK追補契約

## 目的

Keychainへのreplacement保存後に最初のFinalize要求が届かない場合と、Server側のFinalize成功後にACKだけ失われた場合を、旧Credentialの誤abort・未完了状態の固定・早すぎる`AVAILABLE`遷移なしに回復できるようにする。

## Write Scope

- `src/local-runner/credential-lifecycle.ts`
- `tests/unit/awop-05-03-credential-lifecycle.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-03-D2-R5/`（新規Summaryのみ）

## 対象

- [x] Serverが`PREPARED`を返した再接続時に、現在KeychainのCredentialとAuthority metadataを照合し、replacement保存済みなら同じhandleのFinalize／confirmへ、旧Credentialのままならabortへ進む。phaseだけでabortを決めない
- [x] `store.update()`成功後から最初のFinalize要求到達前のprocess再生成を扱い、保存済みreplacementを旧Credentialへ戻さず、Finalize ACK成功後だけ`AVAILABLE`へ遷移する
- [x] Server側でFinalizeが完了した後にACKが失われた場合、currentnessにactive rotationが見えなくても同じhandleを再送し、idempotentな成功確認後だけ`AVAILABLE`へ遷移する
- [x] Authorityが恒久的に`CURRENT`以外を返す再認証拒否時も、Lifecycle内部状態を`PAUSED`／再認証必須へcommitし、後続Authority応答だけで自動復帰しない
- [x] rotation handle、phase、Restore Generation、再試行種別以外のCredential plaintext、metadata、Keychain query、Authority errorをLocal state、Log、共有結果へ保存・出力しない

## 対象外

- async lifecycle入口の排他、stale response防止、Authority timeout／cancellation境界（AWOP-05-03-D2-R6）
- Server／C0のSchema／Migration、HTTPS／WSS wire、Runner Session、Heartbeat、Domain処理
- 実macOS Keychain Evidence、PR Merge、Repository全体Full Check

## 受け入れ条件

- [x] `PREPARED`かつKeychainがreplacementの場合、旧Credentialをabortせず、Authority metadataとvalueを検証して同じhandleのFinalize／confirmへ進み、成功ACK前に`AVAILABLE`へ遷移しない
- [x] `PREPARED`かつKeychainが旧Credentialの場合だけabortし、abort成功後にfresh renewalを許可する。旧CredentialをFinalizeへ渡さない
- [x] FinalizeのServer commit後にclient ACKが失われても、同じhandleのFinalize再送で完了済み成功を受け取り、未完了handleを残したまま通常利用可能へ遷移しない
- [x] Authorityのnon-`CURRENT`再認証拒否後は内部`state`も`PAUSED`、`reauthenticationRequired=true`となり、Authorityが後から`CURRENT`へ戻っても明示的再認証前に復帰しない
- [x] 既存の正常renewal、terminal resolution、R3/R4の非Secret境界とRunner ID維持を壊さない

## 検証

- [x] Unit Test：`verifyReplacement()`→`PREPARED`→Keychain update成功→Finalize到達前crash→再生成後のreplacement確認とFinalize／confirm
- [x] Unit Test：同じcrash経路でKeychainが旧Credentialのままの場合のabortとfresh renewal、旧CredentialをFinalizeへ渡さないこと
- [x] Unit Test：Finalize Server commit成功→ACK loss→同じLifecycleで同一handleを再送し、完了済み成功後だけ`AVAILABLE`
- [x] Unit Test：non-`CURRENT` reauthentication rejection後の内部`PAUSED`／sticky再認証と後続inspect
- [x] Unit Test：Credential plaintext、metadata、Keychain query、Raw Errorの非開示
- [x] 変更PathのTypecheck、対象Lint、対象Unit Test、`git diff --check`

## 実装メモ

既存の`rotationHandle`とFinalize Portを再利用し、D2へServer transactionやCredentialのdurable保存を追加しない。`PREPARED`時は、Authorityが返すreplacement metadataと現在Keychain valueを一致確認できた場合だけ保存済みとして扱い、旧Credentialのままならabortする。Finalizeの完了済みhandle再送はC0契約のidempotencyへ委譲する。Authorityの非同期競合とnetwork timeoutはR6で扱う。

## Coordinator Review

2026-09-01、PR #62の全面再レビューで、`store.update()`成功後から最初のFinalize要求到達前にprocessが落ちると、Serverは`PREPARED`のままなのにD2が保存済みreplacementを誤ってabortし、旧Credentialを有効なまま残す経路が指摘された。また、Server側のFinalize成功後にACKだけ失われた場合、currentnessからhandleが消えるため同一handleを再送できず、永久に`PAUSED`となる経路も指摘された。さらに、non-`CURRENT`の再認証拒否が内部Lifecycle状態へcommitされない分岐が指摘された。既存の8.1／8.4／8.6／18.3、D0の保存後失効順序、R3/R4のhandle／phase契約に沿って、R6のasync排他とは分離して修正する。

## Coordinator受入Evidence（2026-09-01）

- Worker-1のReportとSummaryを確認し、実差分が`src/local-runner/credential-lifecycle.ts`、`tests/unit/awop-05-03-credential-lifecycle.test.ts`、R5 SummaryだけでWrite Scope内に収まっていることを確認した。
- PREPARED再接続時のAuthority metadata／Keychain照合、replacement保存済み時の同一handle Finalize、旧Credential時のabort、Finalize ACK消失後の同一handle再送、non-CURRENT再認証拒否後のsticky `PAUSED`を、対象Unit Test 43件（43 passed／0 failed）で確認した。
- `npm run typecheck:runner`、`npm run typecheck:spikes`、変更PathのESLint、対象Unit Test、`git diff --check`をCoordinator側でも再実行し、すべて成功した。Repository全体Full Check、実macOS Keychain、C0実wireはTicket対象外としてIntegration Gate／PR CIへ委譲する。
