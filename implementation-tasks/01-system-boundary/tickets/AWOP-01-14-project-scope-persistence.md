# AWOP-01-14: Project Scope永続化境界

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/01-overview.md` 3.2、`requirements/02-project-access.md` 4.5
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-01-04
- 依存：AWOP-01-02、AWOP-01-03の親Gate

## 目的

Project Contextを必須とする共通永続化入口を作り、ProjectとEntityの整合性をRepository境界で検査する。

## 対象

- [x] Project Contextなし、または対象Projectと一致しないContextを安全に拒否する
- [x] Project配下の代表的な親子参照でProject境界を再検査する
- [x] Clientが指定したProject IDだけを認可根拠にしない入口を定義する
- [x] Context不足とProject不一致の拒否結果から他Projectの存在を推測できないようにする

## Write Scope

- `src/control-server/persistence/project-context.ts`
- `tests/unit/project-context.test.ts`
- `tests/integration/awop-01-04-project-scope.test.ts`

Schema、Migration、既存Test、共有barrelの変更が必要な場合は実装せずCoordinatorへ返す。

## 対象外

- Membership、Role、Capabilityの主体認可とAPI Endpoint
- Runner／RunnerSessionのProject所有変更
- Workflow状態、Map、Human Gate、Cancel、横断E2E

## 受け入れ条件

- [x] 異なるProjectの親子Recordを関連付けられない
- [x] Project Contextなしでは読み書きできない
- [x] Client指定のProject IDだけでは読み書きできない
- [x] 拒否結果が対象Projectの存在やIDを開示しない

## 検証

- [x] Context欠落、不一致、境界値のUnit Test
- [x] 代表的な複合参照の異Project否定DB Test
- [x] Secret、Token、Payload本文、絶対Pathが拒否Errorへ含まれないことの確認

## 実装メモ

既存Schema／Migrationの複合参照を再利用する。Project認可の主体判定は領域02へ残し、このTaskでは永続化入口のContext整合性だけを扱う。

## Coordinator Review

指定されたSource／Unit／Integration Testの実差分がWrite Scope内であることを確認した。`PROJECT_SCOPE_DENIED`の固定拒否、Module内Context Token、Project単一参照・親子Relation検査、複合FKの異Project否定を確認した。

AWOP-01-14 Summaryの実行記録に従い、対象Unit 5件は成功したが、AWOP-01-14 Integration Test 1件は専用loopback `awop_test`未設定のためSkip／未実行である。`npm run typecheck`、`npm run lint`、`npm test`、`npm run db:validate`、`git diff --check`の結果は維持し、新規TestのPackage／tsconfig登録は別のRepository統合Taskへ引き継ぐ。

P1 metadata訂正: Coordinatorは専用loopback `awop_test`でAWOP-01-14 Integration Testを再実行し、異Project否定とCleanupのEvidenceを確認した後に、このDB checkboxとTicket statusを再判定する。

P2 metadata更新: Coordinatorは`w3-awop-01-04-db-evidence-rerun-20260827` attempt 2を受け入れ、専用`awop_test`でAWOP-01-14の異Project否定DB Test 1件がPassし、Fixture Cleanupがcleanであることを確認したため、DB検証checkboxとTicket statusを確定した。

- [AWOP-01-04 DB Evidence Rerun Summary](../../summaries/tickets/01-system-boundary/AWOP-01-04/20260826T174129Z-worker-1.md)

- [AWOP-01-14 Summary](../../summaries/tickets/01-system-boundary/AWOP-01-14/20260822T171617Z-worker-1.md)
