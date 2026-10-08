# AWOP-03-10-D1: 影響確認APIと現行解析Context

- 状態：DONE
- 優先度：P1
- 見積もり：0.75人日
- 対応要件：AWOP-03-10
- 対応AC：該当なし
- 依存：AWOP-03-10-D0、AWOP-03-09-D1

## 目的

影響確認APIと現行解析Contextを成立させる。

## Write Scope

- `src/control-server/persistence/request-conversation-operation-repository.ts`
- `tests/integration/request-intake-conversation.test.ts`
- `tsconfig.control-plane-tests.json`

- `src/control-server/request/request-impact-analysis.ts`
- `src/control-server/request/request-intake-repository-maps.ts`
- `src/control-server/request/request-intake-context.ts`
- `src/control-server/request/request-production-composition.ts`
- `src/control-server/request/request-plan-control.ts`
- `src/app/api/projects/[projectId]/requests/route-implementation.ts`
- `tests/unit/request-impact-analysis.test.ts`
- `tests/unit/request-intake-repository-maps.test.ts`
- `tests/integration/request-impact-analysis.test.ts`

## 対象外

Task・Map・Contractの更新、実AIへの検証送信、Commit・Push・PR。

## 受け入れ条件

- [x] 親AWOP-03-10の担当Repositoryの受け入れ条件を実装し、読取専用・認可・非更新を保持する。
- [x] 正常系と越境・不正参照・不足・失敗を担当境界で確認する。

## 検証

- [x] 関連Test、型検査、必要なBuildと差分検査。
