# AWOP-05-03-D2-R3: Credential rotationのprepare段階とterminal recovery

- 状態：DONE
- 優先度：P0
- 見積もり：5人日（PRレビュー追補）
- 種別：受入レビュー追補
- 対応要件：`requirements/05-local-runner.md` 8.1、8.4、8.6、`requirements/10-deployment-and-quality.md` 18.3
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 対象Ticket：AWOP-05-03-D2
- 依存：AWOP-05-03-D2-R1／R2、AWOP-05-05-C0のrotation phase／terminal resolution契約

## 目的

`verifyReplacement()`がServer側のdurable rotationを作成した後、Keychain保存前に失敗・再起動した場合と、保存後の未完了rotationが期限切れ・Keychain不在・恒久失効へ進んだ場合を、Credential plaintextを耐久化せず安全にterminal resolutionへ到達させる。

## Write Scope

- `src/local-runner/credential-lifecycle.ts`
- `tests/unit/awop-05-03-credential-lifecycle.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-03-D2-R3/`（新規Summaryのみ）

## 対象

- [x] `verifyReplacement()`後のrotationを、Keychain保存未確認の`PREPARED`と、保存後に旧Credential失効が未完了の`PENDING_FINALIZE`として区別できるAuthority Portへ接続する
- [x] `PREPARED`のhandleを持つ状態では旧CredentialをFinalizeへ渡さず、Keychain保存前の失敗・process再生成後もidempotentなabort／expireで安全に閉じ、新しいreplacementを再試行できるようにする
- [x] `PENDING_FINALIZE`でreplacementがKeychainに存在し有効な場合だけFinalizeし、成功確認前に`AVAILABLE`へ遷移しない
- [x] replacement expiry、Keychain item消失、`REVOKED`／`PROJECT_PERMISSION_LOST`／`GENERATION_MISMATCH`でFinalize不能な場合、terminal resolutionを実行してdangling rotationと旧Credentialの残存を防ぎ、再認証可能な`PAUSED`へ収束させる
- [x] rotation phase／handle以外のCredential plaintext、metadata、Keychain queryをLocal state、Log、Audit、共有結果へ保存・出力しない

## 対象外

- Server側Schema／Migration、HTTPS／WSS、Runner Session、失効Wireそのものの実装
- Authority PortおよびLifecycle APIの同期／非同期形状の変更（AWOP-05-03-D2-R4で実施）
- Backup／Restore実行、実macOS Keychain Evidence、PR Merge

## 受け入れ条件

- [x] `verifyReplacement()`が`PREPARED` handleを返した後にKeychain update／saveが失敗またはprocess再生成しても、旧CredentialをFinalizeへ渡さず、idempotentなterminal operation後に旧Credentialを使ったfresh renewalまたは明示再認証へ進める
- [x] Keychain replacement保存後の`PENDING_FINALIZE`をLifecycle再生成しても、現在KeychainのreplacementだけをFinalizeへ渡し、Finalize成功後だけ`AVAILABLE`へ遷移する
- [x] pending rotation中のreplacement expiry、Keychain item missing、`REVOKED`／`PROJECT_PERMISSION_LOST`／`GENERATION_MISMATCH`では、適切なabort／revoke-both等のterminal resolution成功を確認してから`PAUSED`／再認証必須へ収束し、旧Credentialを有効なまま残さない
- [x] terminal resolutionとFinalizeの再送は同じhandleでidempotentに扱われ、未完了handleを残したまま通常利用可能状態へ進まない
- [x] 既存の正常renewal、transient Keychain failure retry、R2のhandle付きreauthentication拒否、handleなし再認証のRunner ID維持を壊さない

## 検証

- [x] Unit Test：verify成功→durable `PREPARED`→Keychain update失敗→terminal resolution後の再試行
- [x] Unit Test：verify成功→Keychain update前のLifecycle再生成→旧Credentialのまま回復し、旧CredentialをFinalizeへ渡さない
- [x] Unit Test：保存後の`PENDING_FINALIZE`でreplacement expiry／Keychain item missing／恒久失効をterminal resolutionし、再認証可能な状態へ収束する
- [x] Unit Test：Finalize／terminal resolutionの同一handle再送、旧Credential・Credential plaintextの非開示、`AVAILABLE`前の副作用順序
- [x] 変更PathのTypecheck、対象Lint、対象Unit Test、`git diff --check`

## 実装メモ

`CredentialAuthorityDecision`はhandleとphaseを認証済み結果として返し、`PREPARED`はKeychain保存未確認、`PENDING_FINALIZE`はreplacement保存後の失効待ちとして扱う。ServerはCredential plaintextをdurable stateへ保存せず、phaseと非Secret handle／内部参照だけを保持する。PREPAREDは旧Credentialを残したままabortしてfresh replacementを許可し、PENDING_FINALIZEのexpiry・item消失・恒久失効は旧Credentialを残さないterminal resolutionへ進める。具体的なPort名は既存契約を再利用し、将来用途の抽象化を追加しない。

## Coordinator Review

2026-09-01、PR #62の全面再レビューで、`verifyReplacement()`がdurable rotationを作成した直後にKeychain保存前の失敗／crashが起きると、現行D2が旧Credentialを持ったまま安全にabortできず、再起動後の回復手順がないことが指摘された。また、replacement保存後のunfinished rotationがexpiry、Keychain item消失、恒久失効へ進んだ場合にFinalize以外のterminal resolutionがなく、R2のreauthentication guardと組み合わさって再認証不能になる経路も指摘された。`requirements/05-local-runner.md` 8.1／8.4／8.6、`requirements/10-deployment-and-quality.md` 18.3、およびD0の「新Credential保存成功後に旧Credentialを失効する」順序に照らし、R1／R2の完了済みScopeを拡張せず本Ticketで修正する。

## Coordinator受入Evidence（2026-09-01）

- Report `completed` とSummaryを確認し、実装・Unit Test・新規Summaryが本TicketのWrite Scope内であることを確認した。親Ticket、Execution Orderの進捗表示変更はCoordinator側の状態同期であり、WorkerのScope外製品変更は含まれない。
- `CredentialAuthorityDecision`の`phase`を`PREPARED`／`PENDING_FINALIZE`として検証し、前者では旧CredentialをFinalizeへ渡さず同一handleのabort、後者ではKeychainのreplacement確認後だけFinalizeすることを実差分で確認した。Finalize成功前の`AVAILABLE`遷移はなく、expiry・Keychain item missing・恒久的なAuthority statusでは同一handleのterminal resolution後に再認証必須へ収束する。
- `PREPARED`のKeychain update失敗、Lifecycle再生成、abort失敗再送、`PENDING_FINALIZE`のexpiry／item missing／`REVOKED`／`PROJECT_PERMISSION_LOST`／`GENERATION_MISMATCH`、Finalize／terminal resolutionの同一handle再送、秘密情報非開示、既存renewal／R2／handleなしreauthenticationの回帰をUnit Test 35件で確認した。
- Coordinator側で以下を再実行し、すべて成功した：`npm run typecheck:runner`、`npm run typecheck:spikes`、対象Pathの`npx eslint`、JITI Unit Test（35 passed／0 failed）、`npm run build:runner:compiled`、`npm run build:spikes:compiled`、compiled Unit Test（35 passed／0 failed）、`git diff --check`。Runner native buildの既存Swift deprecated warningのみ確認した。
- Server／C0の実wire、Authorityの非同期化、実macOS Keychain Evidence、Repository全体Full Checkは本Ticketの対象外であり、R4／D3／Integration Gate／PR CIへ委譲する。C0がterminal resolutionで旧Credentialを残さないことは、確定済みphase／terminal契約のServer責務として扱う。
