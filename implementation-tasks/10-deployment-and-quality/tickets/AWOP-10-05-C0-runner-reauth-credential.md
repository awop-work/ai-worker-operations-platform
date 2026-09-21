# AWOP-10-05-C0: Restore後Runner再認証

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18.3
- 対応AC：AC-08、AC-17
- 親チケット：AWOP-10-05
- 依存：AWOP-05-09、AWOP-10-04

## Write Scope

- `credential-lifecycle.ts`
- `transport-session.ts`
- `transport-session-authority.ts`
- `runner-registration-state.ts`
- `tests/unit/awop-10-05-c0-runner-reauth-credential.test.ts`
- `tests/integration/awop-10-05-c0-runner-reauth-credential.test.ts`

Runner ID維持、新Credential、再認証前のTransport操作拒否に必要なRunner側の既存境界だけを変更する。Control Planeの発行正本、Wire契約の新設、C1の状態照合・Git操作は対象外とする。

## 目的

Runner IDを維持したまま再認証し、新Credential発行完了までCommand開始を禁止する。

## 対象

- [x] Runner ID維持の再認証を実装する
- [x] 新Credentialを発行する
- [x] 再認証前Commandを拒否する
- [x] 通常再接続Reconcilerを再利用する

## 受け入れ条件

- [x] 再認証前RunnerからCommandを開始できない
- [x] Restore専用Reconcilerを別実装しない
- [x] 旧Credentialを再利用しない

## 検証

- [x] Credential再発行Test

## Coordinator受入記録（2026-09-21、attempt-01）

- Report `worker-host/worker-1/AWOP-10-05-C0/attempt-01/coordination-report.json`を確認し、`_collect AWOP-10-05-C0`後にRunner差分をWrite Scope内の6 Pathだけであることを確認した。
- Workerの専用Unit／Integration Test、関連Test、全Unit 292件、全Integration 35件、TypeScript source／test checks、`git diff --check`が成功した。通常の`npm run typecheck`には、既存のRunner環境にProtocol packageが解決できない診断と、既存`remote-cancel-http.ts`のDOM型診断が残るため、DOM付きWorker検証結果を採用した。
- Runner ID維持、新CredentialのKeychain更新、旧Session失効、再認証前Command拒否、旧Credential再利用拒否を専用Testで確認し、Restore専用Reconcilerを追加していないことを差分で確認した。
- AWOP-10-05-C0を受入し、状態をDONEへ更新した。
