# 01 システム境界と共通基盤

- 対応要件：[01 サービス概要とシステム境界](../../requirements/01-overview.md)
- 実装計画：[IP-01 システム境界と共通基盤](../../implementation-plan.md#ip-01-システム境界と共通基盤)
- 標準工数：35人日

## チケット

| ID | 題名 | 人日 | 依存 | ファイル |
| --- | --- | ---: | --- | --- |
| AWOP-01-01 | RepositoryとTooling基盤 | 5 | なし | [AWOP-01-01](./tickets/AWOP-01-01.md) |
| AWOP-01-02 | 共有IDと通信契約 | 6 | AWOP-01-01 | [AWOP-01-02](./tickets/AWOP-01-02.md) |
| AWOP-01-03 | PostgreSQL、Prisma、Migration基盤 | 8 | AWOP-01-01 | [AWOP-01-03](./tickets/AWOP-01-03.md) |
| AWOP-01-04 | Project Scope、Version、復元世代の共通永続化 | 6 | AWOP-01-02、AWOP-01-03、IP-13初期決定 | [AWOP-01-04](./tickets/AWOP-01-04.md) |
| AWOP-01-05 | 状態機械Test Harness | 5 | AWOP-01-02、AWOP-01-03 | [AWOP-01-05](./tickets/AWOP-01-05.md) |
| AWOP-01-06 | 構造化Log、Correlation、Secret伏字 | 5 | AWOP-01-01、AWOP-01-02 | [AWOP-01-06](./tickets/AWOP-01-06.md) |
| **合計** |  | **35** |  |  |

6人日以上のAWOP-01-02、AWOP-01-03、AWOP-01-04は親チケットである。担当者は着手前に、対象と受け入れ条件を変えず、1〜5人日の子チケットへ分割する。

## 分割済み子チケット

子チケットの人日は親チケットの内訳であり、領域合計へ二重計上しない。

| 親 | 子 | 人日 | 子の依存 |
| --- | --- | ---: | --- |
| AWOP-01-02 | [AWOP-01-07](./tickets/AWOP-01-07-shared-envelope-types.md) | 3 | AWOP-01-01 |
| AWOP-01-02 | [AWOP-01-08](./tickets/AWOP-01-08-operation-identity-validation.md) | 3 | AWOP-01-07 |
| AWOP-01-03 | [AWOP-01-09](./tickets/AWOP-01-09-postgres-prisma-baseline.md) | 3 | AWOP-01-01 |
| AWOP-01-03 | [AWOP-01-10](./tickets/AWOP-01-10-migration-constraints-recovery.md) | 3 | AWOP-01-09 |
| AWOP-01-03 | [AWOP-01-11](./tickets/AWOP-01-11-test-db-concurrency.md) | 2 | AWOP-01-09、AWOP-01-10 |
| AWOP-01-06 | [AWOP-01-06-D0](./tickets/AWOP-01-06-D0-correlation-transport-contract.md) | 1 | AWOP-01-06監査、AWOP-03-01／03-02、AWOP-04-02、AWOP-05-05／05-06、AWOP-09-01／09-02 |
| AWOP-01-06 | [AWOP-01-06-D1](./tickets/AWOP-01-06-D1-correlation-context-validator.md) | 1 | AWOP-01-06-D0、AWOP-01-07／01-08 |

## 受入Evidence支援

次のFollow-upは、既存子チケットの受入条件を検証するための環境支援であり、親チケットの業務SchemaやMigration範囲を拡張しない。実行順のW1本体とは別に、対象Evidenceが不足している間だけ扱う。

| ID | チケット | 人日 | 対象Ticket |
| --- | --- | ---: | --- |
| AWOP-01-12 | [専用Local PostgreSQL準備と実DBEvidence](./tickets/AWOP-01-12-local-postgresql-evidence.md) | 1 | AWOP-01-09 |
| AWOP-01-13 | [専用Local PostgreSQL Provisioning](./tickets/AWOP-01-13-local-postgresql-provisioning.md) | 1 | AWOP-01-09 |

## 推奨順

1. AWOP-01-01を完了する。
2. AWOP-01-07を完了してからAWOP-01-08を進め、AWOP-01-09を完了してからAWOP-01-10とAWOP-01-11を進める。
3. AWOP-01-08の完了後にAWOP-01-06を進め、AWOP-01-08とAWOP-01-11の完了後にAWOP-01-04とAWOP-01-05を進める。

## 領域外

- Project、認証、Role、Capabilityの業務実装は領域02で扱う。
- Workflowの状態とWorkerの実行契約は領域04、Runner processとOperation Journalは領域05で扱う。
- Mapは領域08、画面Componentと通信Endpointは領域09で扱う。
- Human GateとCancelは領域07、横断E2Eは領域12で扱う。
