# AWOP-05-03-D2-R4: Credential Authorityの非同期Port境界

- 状態：BACKLOG
- 優先度：P1
- 見積もり：2人日（PRレビュー追補）
- 種別：受入レビュー追補
- 対応要件：`requirements/05-local-runner.md` 8.4、8.6、`requirements/10-deployment-and-quality.md` 18.3
- 対応AC：AC-17、AC-21、20.1共通安全確認
- 親チケット：AWOP-05-03
- 対象Ticket：AWOP-05-03-D2
- 依存：AWOP-05-03-D2-R3、AWOP-05-05-C0のasync Authority adapter契約

## 目的

HTTPS／WSSを所有するC0の非同期I/Oを、同期blocking bridgeや未解決Promiseの誤判定なしにD2のCredential lifecycleへ接続できるAuthority Portへ揃える。

## Write Scope

- `src/local-runner/credential-lifecycle.ts`
- `tests/unit/awop-05-03-credential-lifecycle.test.ts`
- `implementation-tasks/summaries/AWOP-05-03-D2-R4/`（新規Summaryのみ）

## 対象

- [ ] Authorityの`inspect()`、`verifyReplacement()`、Finalize／terminal resolutionをawait可能なPortとして表現し、D2の各入口で結果をawaitしてから状態を変更する
- [ ] 非同期失敗、拒否、未解決結果を例外・内部値なしの安定した理由Codeへ収束させ、`AVAILABLE`やSession／Domain処理を先行させない
- [ ] 既存のrotation phase、Keychain順序、再認証必須境界、同一Runner ID、不変の安全停止をasync化後も維持する
- [ ] Fake Authorityと全Unit Testのawait境界を更新し、同期的に見えるMockだけで契約を隠さない

## 対象外

- C0の実HTTPS／WSS、Server Schema／Migration、Runner Session、Heartbeat、失効Wireの実装
- Credential rotation phase／terminal resolutionの意味変更（AWOP-05-03-D2-R3で確定）
- 実macOS Keychain Evidence、PR Merge

## 受け入れ条件

- [ ] Authorityの認証・Finalize・terminal resolutionの各ACKをawaitし、ACK前にKeychain後続処理や`AVAILABLE`へ進まない
- [ ] C0がasync network adapterを実装しても、D2へ同期blocking bridgeやPromise objectの未検証なままの入力を要求しない
- [ ] 既存の成功、失敗、retry、再起動、terminal resolution、秘密情報非開示のUnit Testがasync Portで通る

## 検証

- [ ] Unit Test：resolve／verify／Finalizeの遅延ACK、拒否、例外時の順序とfail-closed
- [ ] Unit Test：async化後の通常renewal、reauthentication、pending recovery、terminal resolution
- [ ] `npm run typecheck:runner`、`npm run typecheck:spikes`、対象Lint、compiled Unit Test、`git diff --check`

## 実装メモ

C0のHTTPS／WSS呼び出しはasync I/Oとして扱う。D2のLocal Keychain操作は既存の同期境界を維持できるが、Authorityから受け取る認証結果とFinalize／terminal resolutionのACKはPromise完了後だけ利用する。同期APIを残すための自前blocking実装は追加しない。

## Coordinator Review

2026-09-01、PR #62の全面再レビューで、C0がHTTPS／WSSを所有する一方、D2の`CredentialLifecycleAuthority`とpublic lifecycle APIが完全同期であり、C0実装時に不自然な同期bridgeまたはAPI再変更を招くことが指摘された。C0のasync adapterとD2のawait境界を正式契約へ固定し、R3で確定するrotation semanticsとは別Ticketで実装する。
