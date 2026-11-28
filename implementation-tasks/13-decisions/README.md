# 13 決定事項と技術スパイク

中央リポジトリで判断とチケットの対応を確認するには `npm run check:decision-mapping`、未確定の判断は `npm run check:open-decisions`、要件・受入ケース・チケット依存・工数の照合は `npm run check:traceability` を使う。各コマンドは不整合を列挙し、1件でもあれば終了コード1を返す。


- 対応要件：[13 決定事項](../../requirements/13-decisions.md)
- 実装計画：[IP-13](../../implementation-plan.md)
- 標準工数：30人日

この領域は、確定済み決定の実装対応を確認し、未決定事項を実装前に閉じるための作業である。ここでは本番機能を重複実装しない。5人日を超えるチケットはない。

## 管理成果物

- [A-01〜A-25 実装対応表](./A-DECISION-MAPPING.md)
- [B-01〜B-09 決定管理簿](./open-decisions.md)
- [P0要件TraceabilityとAWOP-13-08再見積もり](./TRACEABILITY.md)

次の検査はNode.js標準機能だけを使い、決定ID、必須欄、Ticket参照、安定要件ID、AC Coverage、依存循環、P0工数の正規化、正本との対応を確認する。

```sh
npm run check:decisions
```

## チケット

| ID | チケット | 人日 | 主な依存 |
| --- | --- | ---: | --- |
| AWOP-13-01 | [確定済み決定A-01〜A-24の実装対応表](./tickets/AWOP-13-01-decision-mapping.md) | 4 | なし |
| AWOP-13-02 | [未決定事項B-01〜B-08の決定管理](./tickets/AWOP-13-02-open-decisions.md) | 3 | なし |
| AWOP-13-03 | [検討事項C-01〜C-08の除外と代替動作](./tickets/AWOP-13-03-deferred-items.md) | 2 | AWOP-13-01 |
| AWOP-13-04 | [Runner安全境界の技術スパイク](./tickets/AWOP-13-04-runner-safety-spike.md) | 5 | AWOP-13-01 |
| AWOP-13-05 | [DB排他と内容同一性の技術スパイク](./tickets/AWOP-13-05-concurrency-identity-spike.md) | 5 | AWOP-13-01 |
| AWOP-13-06 | [認証失効、複数Runner、Task Group規則の決定](./tickets/AWOP-13-06-action-matrices.md) | 4 | AWOP-13-02 |
| AWOP-13-07 | [検証、監査、容量、復旧、保持条件の決定](./tickets/AWOP-13-07-quality-decisions.md) | 4 | AWOP-13-02 |
| AWOP-13-08 | [安定要件ID、追跡表、再見積もり](./tickets/AWOP-13-08-traceability-reestimate.md) | 3 | AWOP-13-01〜AWOP-13-07 |
| **合計** |  | **30** |  |

## Decision追補

次のTicketは標準工数へ二重計上しない後続Decision追補である。

| ID | チケット | 人日 | 主な依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-13-20 | [Project単位のRepository排他所属とControl Server負荷境界](./tickets/AWOP-13-20-project-repository-load-boundaries.md) | 3 | A-11、A-12、A-15、AWOP-02-02、AWOP-02-07、AWOP-06-05、AWOP-13-07 | DONE |
| AWOP-13-18-R1 | [B-07 Ubuntu 26.04 LTS改訂](./tickets/AWOP-13-18-R1-b07-ubuntu-26-04-revision.md) | 2 | AWOP-13-18、B-07 Revision 2承認 | DONE |

## 推奨順

1. AWOP-13-01〜03で決定済み、未決定、初期Release外を分ける。
2. AWOP-13-04とAWOP-13-05で高リスクな実現方式だけを検証する。
3. AWOP-13-06とAWOP-13-07を承認し、AWOP-13-08で要件とチケットを結び直す。

## 領域外

- 各機能領域の本番実装
- P1候補の先行実装
- 承認者の合意が必要な数値や方針の推測による確定
- 技術スパイク用コードの無条件な製品コード転用
