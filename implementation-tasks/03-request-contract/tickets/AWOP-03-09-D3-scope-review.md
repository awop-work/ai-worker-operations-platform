# AWOP-03-09-D3: 対象Repositoryの理由の承認表示

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：利用者追加指示、AWOP-03-09
- 対応AC：該当なし
- 依存：AWOP-03-09-D0

## 目的

利用者が承認前に対象の追加理由と、対象外のRepositoryの判断を確認できるようにする。

## Write Scope

- `src/app/request-contract-approval-api.ts`
- `src/app/request-contract-approval-logic.ts`
- `src/app/request-contract-approval.tsx`
- `src/app/request-contract-approval.module.css`
- `tests/request-contract-approval/`
- `tests/request-contract-approval.test.ts`
- `tests/request-contract-approval-scope.test.ts`

## 受け入れ条件

- [x] 任意repositoryAssessmentsを共通Parserで検証し表示する。旧Contractの表示を壊さない。
- [x] 必要な変更・理由・未変更時の結果・受け入れ条件を示す。内部Map IDやNode IDを主要表示しない。
- [x] Repository名を既存参照で表示し、権限・承認・古いVersionの検証を維持する。
- [x] 表示・否定系・操作、型検査・Lintを確認する。

## 検証

関連API／logic／render／interaction Testと必要なBuild。実際の承認は行わない。
