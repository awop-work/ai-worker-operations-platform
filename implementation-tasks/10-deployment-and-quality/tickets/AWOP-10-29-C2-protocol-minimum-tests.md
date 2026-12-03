# AWOP-10-29-C2: Protocol Testの最小保証集合整理

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 親チケット：AWOP-10-29
- 対応要件：既存要件・ACの保証を維持するTest整理（新規要件なし）
- 対応AC：なし（共有Protocol Contractの最小集合化）
- 依存：AWOP-10-19-C2、AWOP-10-22
- Execution Repository：`awop-protocol`

## 目的

共有Protocolの公開Contract、identity、version／互換性、否定系を保証するTestを残し、同一の公開保証を重複するCaseだけを削除する。共有Contractを実装詳細へ置き換えず、判断不能なTestは残す。

## Write Scope

- `tests/`
- `package.json`
- `tsconfig.json`
- `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-29-C2/`

## 対象

- [x] 4件のTestを公開Contract、identity／version、否定系、fixture専用に分類する
- [x] 共有Contractの固有保証を残し、完全に重複するCaseだけを削除する
- [x] 削除に伴うscript／tsconfigの直接参照だけを更新し、Summaryに分類と削除理由を記録する

## 対象外

- `src/`、公開Protocol Contract、requirements、正式Ticket
- Control Plane、Runner、Web、中央仕様Repository
- Assertion弱体化、Skip追加、Test追加、生成物の手動削除

## 受け入れ条件

- [x] 全Testの保持・削除・未確認分類と削除EvidenceがSummaryにある
- [x] Protocolの公開Contract、identity／version、否定系の固有保証を欠落させていない
- [x] 削除後のTest discovery、script、tsconfigが壊れていない
- [x] C2のWrite Scope外に変更がなく、新規Testが追加されていない
- [x] 対象build／Test入口、参照検索、Lint、`git diff --check`が確認できる

## 検証

- [x] Test登録数・Path・Contract対応の削除前後比較（29登録→28登録、4ファイルを保持）
- [x] `npm run build`または既存build入口
- [x] 既存のProtocol Test入口（28件、失敗0・skip 0）
- [x] 削除Path／Test名／scriptの稼働中参照検索
- [ ] `npm run lint`または既存Lint入口（`package.json`にlint scriptなし）
- [x] `git diff --check`

## Coordinator実行記録

- Group：AWOP-10-29
- Integration target：`main`
- Group Branch：`coordination/awop-implementation-maintainability-20260914`
- 所有者：Coordinator
- Worktree：Group Branchの`awop-protocol` Runtime worktree

## Coordinator受入Evidence

- Worker-3のcompleted Reportを回収し、実差分が`tests/internal-api-contract.test.ts`と`tests/operation-identity.test.ts`の2 Testだけであることを確認した。削除は、変更payloadを使う既存のidentity mismatch検証で代替されるclaimed-digest mismatch 1 Caseと、直前のpublic-error Testが包含するerror-redaction assertion 1 Caseに限定されている。公開Contract、identity／version、replay／generation、結果Event、否定系／Security保証は残っている。
- `npm test`（28件）、`npm run typecheck`、`npm run build`、登録数／参照／Scope監査、isolated npm cacheでの`npm pack --dry-run`、`git diff --check`は成功した。`npm run lint`はProtocolにscriptがないため実行不可である。`package.json`、`tsconfig.json`、`src/`、他Repositoryの変更はない。
