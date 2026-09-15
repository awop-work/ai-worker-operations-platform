# AWOP-10-30-C2: Protocol残存Testの追加縮減

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 親チケット：AWOP-10-30
- 対応要件：既存要件・AC・公開Protocol Contractの機能保証を維持するTest整理
- 対応AC：AWOP-10-29-C2、既存Protocol Ticketの受入条件
- 依存：AWOP-10-29-C2
- Execution Repository：`awop-protocol`

## 目的

AWOP-10-29-C2で残したProtocol Testを再監査し、公開Contract、identity、version／互換性、否定系の固有保証を損なわない範囲で、追加の重複・fixture専用・実装詳細Caseだけを削除する。Testを追加しない。

## Write Scope

- `tests/`
- `package.json`
- `tsconfig.json`

## 対象

- [x] 全現行Testを公開Contract、identity／version、否定系、fixture専用へ再分類する
- [x] 同じ公開保証を完全に代替するCaseだけを削除する
- [x] 削除PathとTest名、代替根拠または要件外根拠をReportへ記録する

## 対象外

- `src/`、公開Protocol Contract、version／互換性仕様の変更
- 公開Contract、identity、version、Security、否定系の唯一のTestの根拠なし削除
- Test追加、Assertion弱体化、Skip追加、生成物の手動削除

## 受け入れ条件

- [x] 全Testの保持・削除・判断不能分類と根拠がある
- [x] Protocolの公開Contract、identity／version、否定系／Securityの固有保証が残る
- [x] Test discovery、設定、scriptが壊れていない
- [x] `src/`、公開Contractの差分がなく、新規Testがない
- [x] 対象Test、build、typecheck、参照検索、`git diff --check`を確認する

## 検証

- [x] Test登録数・Path・Contract対応の削除前後比較
- [x] Test入口、build、typecheck
- [x] identity、version、否定系、Security確認
- [x] 削除参照検索と`git diff --check`

## Coordinator実行記録

- Group：AWOP-10-30
- Integration target：`main`
- Group Branch：`coordination/awop-implementation-maintainability-20260914`
- 所有者：Coordinator
- Worktree：Group Branchの`awop-protocol` Runtime worktree

## Coordinator受入Evidence

- Worker-3のcompleted ReportとSummaryを回収し、実差分が`tests/internal-api-contract.test.ts`の1ファイル、1 Case削除だけであることを確認した。削除した`invalid requests do not reach a state-changing callback`は、Contract validatorの例外動作をテストハーネス側の可変カウンターで再確認するharness専用Caseであり、公開Contractの検証ではない。公開Envelope、unsupported versionのpayload未読、serializer表現、response coupling、public error、malformed／Security、operation identity／replay／generationは既存Caseに残っている。
- Test登録数は28件から27件へ減少し、4つのTest Pathを保持した。`npm test`（27件、失敗0・skip 0）、`npm run typecheck`、`npm run build`、`npm pack --dry-run`、削除参照検索、`git diff --check`は成功した。Protocolにlint scriptはないため、追加のlint実行対象はない。`src/`、公開Contract、package設定、他Repositoryの変更はない。
