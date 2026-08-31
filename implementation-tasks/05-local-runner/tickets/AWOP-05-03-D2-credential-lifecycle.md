# AWOP-05-03-D2: Credential lifecycleと再認証

- 状態：BLOCKED
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/05-local-runner.md` 8.6、`requirements/10-deployment-and-quality.md` 18.3
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 依存：AWOP-05-03-D1、AWOP-05-05／10-04／10-05契約

## 目的

Credentialのexpiry、renewal、revocation、Runner削除、Project権限喪失、Restore Generation変更をLocal lifecycleへ接続し、Runner IDを維持した再認証を可能にする。

## Write Scope

- `src/local-runner/credential-lifecycle.ts`
- `tests/unit/awop-05-03-credential-lifecycle.test.ts`

## 対象

- [ ] 旧／失効Credentialと期限境界を接続中も含めて拒否する
- [ ] Runner削除、Project権限喪失、Generation不一致で新しい指示・結果・外部副作用を止める
- [ ] 新Credentialの再認証後もRunner IDを維持し、別Runnerへ自動移行または自動再開しない

## 対象外

Backup／Restore実行、Browser再Login、Project Membership／Binding更新、Transport／Session／Heartbeat、UI、Schema／Migration。

## 受け入れ条件

- [ ] 旧／revoked CredentialからTask、Result、Event、Artifact、Git操作報告を反映しない
- [ ] 権限・Generationの正本判定を注入し、Project認可やRestoreを再実装しない
- [ ] 未承認のTTL／更新Trigger／失効Wireを発明しない

## 検証

- [ ] Unit Test：期限直前／境界／後、旧値、失効、削除、権限喪失、Generation変更、同一Runner IDの再認証

## 実装停止Gate

AWOP-05-05の接続中失効、AWOP-10-04のGeneration切替、AWOP-10-05の再認証／照合契約が未確定なら独自実装しない。
