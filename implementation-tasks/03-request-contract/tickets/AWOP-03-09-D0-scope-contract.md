# AWOP-03-09-D0: Repository判断とMap Context契約

- 状態：DONE
- 優先度：P1
- 見積もり：0.75人日
- 対応要件：利用者追加指示、AWOP-03-09
- 対応AC：該当なし
- 依存：AWOP-09-19-C19-R9

## 目的

親AWOP-03-09の型・Parser・範囲検証をProtocolで固定する。

## Write Scope

- `common/repository-scope-assessment.ts`
- `common/index.ts`
- `runner-api/task-contract-schema.ts`
- `runner-api/request-intake-contract.ts`
- `tests/request-intake-contract.test.ts`
- `tests/task-contract-schema.test.ts`
- `tests/repository-scope-assessment.test.ts`

## 受け入れ条件

- [x] Context 3と任意Contract assessmentを閉じた型と実行時Parserで扱い、Context 1/2・旧Contractを維持する。
- [x] 余分な対象、判断未確定、Map参照・Scope不一致、無効な受入条件番号、Path越境、非データPropertyを拒否する。
- [x] 関連Test、型検査、Buildを確認し、依存側へ生成物を安全に渡す。

## 検証

Protocol関連Testとnpm run typecheck、npm run build、diff check。
