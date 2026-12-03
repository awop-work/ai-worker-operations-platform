# AWOP-05-03-D2: Credential lifecycleと再認証

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/05-local-runner.md` 8.6、`requirements/10-deployment-and-quality.md` 18.3
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 依存：AWOP-05-03-D1、AWOP-05-05／10-04／10-05契約

## 目的

Credentialのexpiry、renewal、revocation、Runner削除、Project権限喪失、Restore Generation変更をLocal lifecycleへ接続し、Runner IDを維持した再認証を可能にする。

## AWOP-05-05-C0との境界契約（2026-09-01確定）

- D2はLocal Runner内のCredential lifecycle判定とKeychain更新だけを所有し、C0は認証済みVersion付きTransportとRunner Sessionだけを所有する。D2はSession ID、Transport、Heartbeat、Project認可を持たない。
- D2が受け取るBinding、Credentialの現在性、Project権限、Restore Generationは、C0またはServer側で認証・検証済みの入力に限る。Clientが送ったRunner／Owner／Project ID、保存済みKeychain item単独、Credential値を認証根拠にしない。
- D2はD0で確定した30日TTL、期限7日前の更新、現在Credentialでの更新、新Credential保存後の旧Credential失効を使う。期限切れ、Server失効、Runner削除、権限喪失、Generation不一致、Keychain不在・拒否は`PAUSED`と安定した理由Codeへ収束させる。
- D2が`PAUSED`または再認証要求を返した後、C0は接続中を含むCommand、Result、Event、Artifact、Git操作報告を受け付けない。Heartbeatまたは安全な状態表示を許可する場合も、Domain処理の認可や再開根拠には使わない。
- 再認証後は同じRunner IDを維持し、C0は新しいSession IDを発行して旧Sessionを無効化する。Credential更新・再認証・Generation照合が完了するまで、Taskの自動再開、別Runnerへの自動移行、外部副作用を行わない。
- C0との実際のHTTPS／WSS Header・Frame・失効通知WireはIP-01／C0の所有範囲に残し、D2は未承認の通信形式やTTL、Server認証を追加しない。D2とC0の共有結果面にはCredential値、Keychain query、OS Error、絶対Path、Raw Payloadを含めない。

## Write Scope

- `src/local-runner/credential-lifecycle.ts`
- `tests/unit/awop-05-03-credential-lifecycle.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-03-D2/`（新規Summaryのみ）

## 対象

- [x] 旧／失効Credentialと期限境界を接続中も含めて拒否する
- [x] Runner削除、Project権限喪失、Generation不一致で新しい指示・結果・外部副作用を止める
- [x] 新Credentialの再認証後もRunner IDを維持し、別Runnerへ自動移行または自動再開しない

## 対象外

Backup／Restore実行、Browser再Login、Project Membership／Binding更新、Transport／Session／Heartbeat、UI、Schema／Migration。

## 受け入れ条件

- [x] 旧／revoked CredentialからTask、Result、Event、Artifact、Git操作報告を反映しない
- [x] 権限・Generationの正本判定を注入し、Project認可やRestoreを再実装しない
- [x] 未承認のTTL／更新Trigger／失効Wireを発明しない
- [x] renewal／再認証の成功判定とTTL判定はAuthorityが返す認証済みCredential metadataだけを使い、呼出側metadataの改変およびAuthority metadata不在・不一致をfail-closedにする
- [x] 再認証必須の`PAUSED`状態では、Authorityが`CURRENT`へ戻っただけで`renew()`が状態を解除せず、再認証前にKeychain更新または`AVAILABLE`遷移を行わない
- [x] `CREDENTIAL_ACCESS_DENIED`／`CREDENTIAL_UNAVAILABLE`による一時的な`PAUSED`では再認証必須に固定せず、Keychain／OS復旧後の`inspect()`／`renew()`再試行を許可し、D0で定めた明示失効・期限切れ・Item消失・Owner／権限変更の再認証必須境界は維持する
- [x] renewalはAuthorityのreplacement検証、Keychainへの新Credential保存、旧Credential失効要求をこの順序で実行し、Keychain保存失敗時は旧Credentialを失効せず、失効要求失敗時は`AVAILABLE`へ遷移せず再試行可能にする

## 検証

- [x] Unit Test：期限直前／境界／後、旧値、失効、削除、権限喪失、Generation変更、同一Runner IDの再認証
- [x] Unit Test：呼出側metadataを改変してもAuthorityの正規metadataを採用し、Authority metadata不在・不一致ではKeychain更新とAVAILABLE遷移を行わない
- [x] Unit Test：失効／Runner削除／権限喪失／Generation不一致後にAuthorityが`CURRENT`へ戻ってもrenewalを拒否し、Keychain updateを行わない
- [x] Unit Test：一時的な`CREDENTIAL_ACCESS_DENIED`の`get()`復旧後に`inspect()`を再評価でき、期限前のrenewalで一時的に`CREDENTIAL_UNAVAILABLE`となった`update()`を再試行できる
- [x] Unit Test：replacement検証→Keychain更新→旧Credential失効要求の順序、Keychain更新失敗時の失効要求未実行、失効要求失敗時の再試行可能な`PAUSED`を確認する

## Coordinator受入Evidence（2026-09-01）

- Worker-1の変更Pathは`src/local-runner/credential-lifecycle.ts`、`tests/unit/awop-05-03-credential-lifecycle.test.ts`、新規Summaryだけで、Write Scope内に収まっていることを確認した。
- 期限境界、revoked／削除／権限喪失／Generation不一致、旧Credential拒否、接続中の保護操作拒否、Keychain更新、同一Runner IDの再認証、自動Resume／Migration禁止、およびAuthority metadata境界をUnit Test 19件で確認した。
- PR #62のReview指摘に対し、呼出側metadataの日付を改変してもAuthorityの正規metadataを採用し、Authority metadataの不在・不一致ではKeychain更新／保存と`AVAILABLE`遷移を行わないことをrenewal／再認証の双方で確認した。
- PR #62の新たなReview指摘に対し、失効／Runner削除／権限喪失／Generation不一致後にAuthorityが`CURRENT`へ戻っても、再認証必須の`PAUSED`を維持し、renewalがKeychainを更新しないことを4条件のUnit Testで確認した。
- PR #62の新しいReview指摘に対し、`CREDENTIAL_ACCESS_DENIED`／`CREDENTIAL_UNAVAILABLE`を一時的な`PAUSED`として再試行可能にし、再認証必須状態の理由とラッチをTransient失敗で解除・上書きしないことを確認した。
- PR #62の新しいReview指摘に対し、replacement検証→Keychain更新→旧Credential失効要求の順序を確認し、Keychain更新失敗時の失効要求未実行と、失効要求失敗時の`PAUSED`維持・同一要求再試行をUnit Testで確認した。
- `npm run typecheck:runner`、`npm run typecheck:spikes`、`npm run build:runner:compiled`、`npm run build:spikes:compiled`、対象compiled Unit Test（19 passed／0 failed）、対象ESLint、`git diff --check`が成功した。Swiftの既存deprecated warningのみで、Full CheckはIntegration Gate／PR CIへ委譲する。

## 実装停止Gate

AWOP-05-05の接続中失効、AWOP-10-04のGeneration切替、AWOP-10-05の再認証／照合契約が未確定なら独自実装しない。
