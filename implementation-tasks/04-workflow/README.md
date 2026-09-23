# 04 開発Workflow

- 対応要件：[04 開発Workflow](../../requirements/04-workflow.md)
- 実装計画：[IP-04 開発Workflow](../../implementation-plan.md#ip-04-開発workflow)
- 標準工数：160人日

## チケット

| ID | 題名 | 人日 | 依存 | ファイル |
| --- | --- | ---: | --- | --- |
| AWOP-04-01 | Task表示状態と内部工程 | 12 | AWOP-01-02〜01-05、AWOP-03-05 | [AWOP-04-01](./tickets/AWOP-04-01.md) |
| AWOP-04-02 | Run Controller、Timeout、Retry | 14 | AWOP-04-01、AWOP-01-03 | [AWOP-04-02](./tickets/AWOP-04-02.md) |
| AWOP-04-03 | Supervisor Adapterとtyped proposal | 14 | AWOP-03-02、AWOP-03-04、AWOP-04-01 | [AWOP-04-03](./tickets/AWOP-04-03.md) |
| AWOP-04-04 | Explore Task lifecycle | 10 | AWOP-04-02、AWOP-04-03、AWOP-03-05 | [AWOP-04-04](./tickets/AWOP-04-04.md) |
| AWOP-04-05 | Implementation Worker実行契約 | 12 | AWOP-04-02、AWOP-03-06、領域05と06の契約 | [AWOP-04-05](./tickets/AWOP-04-05.md) |
| AWOP-04-06 | VerifierとValidation結果 | 12 | AWOP-04-05 | [AWOP-04-06](./tickets/AWOP-04-06.md) |
| AWOP-04-07 | Evaluatorと再計画入力 | 10 | AWOP-04-05、AWOP-04-06、AWOP-03-04 | [AWOP-04-07](./tickets/AWOP-04-07.md) |
| AWOP-04-08 | 検証Snapshotと内容同一性 | 18 | AWOP-04-06、AWOP-04-07、AWOP-03-05、領域08のVerified Impact契約 | [AWOP-04-08](./tickets/AWOP-04-08.md) |
| AWOP-04-09 | Finalizer Commit | 10 | AWOP-04-08、領域05のFinalizer契約 | [AWOP-04-09](./tickets/AWOP-04-09.md) |
| AWOP-04-10 | Finalizer Push、Draft PR、冪等性 | 14 | AWOP-04-08、AWOP-04-09 | [AWOP-04-10](./tickets/AWOP-04-10.md) |
| AWOP-04-11 | Integration Evidence、Baseline、DONE | 20 | AWOP-04-08、AWOP-04-10、領域07、08、09の結合 | [AWOP-04-11](./tickets/AWOP-04-11.md) |
| AWOP-04-12 | 異常、stale、再送の結合試験 | 14 | AWOP-04-01〜AWOP-04-11 | [AWOP-04-12](./tickets/AWOP-04-12.md) |
| **合計** |  | **160** |  |  |

全チケットが5人日を超える親チケットである。担当者は着手前に、対象と受け入れ条件を変えず、1〜5人日の子チケットへ分割する。

## 推奨順

1. AWOP-04-01を先に固定し、AWOP-04-02とAWOP-04-03を並行する。
2. AWOP-04-04とAWOP-04-05を進め、Implementation契約の固定後にAWOP-04-06とAWOP-04-07を進める。
3. AWOP-04-08で検証対象の同一性を固定する。
4. AWOP-04-09、AWOP-04-10、AWOP-04-11を順に進める。
5. 領域05、07、08、09との契約結合後にAWOP-04-12を実施する。

## 着手状況（2026-09-17）

| Ticket | 状態 | Group Branch | Worker |
| --- | --- | --- | --- |
| AWOP-04-02 | DONE | `coordination/awop-03-06-03-07-04-02` | — |
| AWOP-04-02-D0 | DONE | `coordination/awop-03-06-03-07-04-02` | — |
| AWOP-04-02-D1 | DONE | `coordination/awop-03-06-03-07-04-02` | — |
| AWOP-04-02-D2 | DONE | `coordination/awop-03-06-03-07-04-02` | — |
| AWOP-04-05 | DONE | `coordination/awop-04-05-20260914` | — |
| AWOP-04-05-D0 | DONE | `coordination/awop-04-05-20260914` | worker-2 |
| AWOP-04-05-D1 | DONE | `coordination/awop-04-05-20260914` | worker-1 |
| AWOP-04-05-D2 | DONE | `coordination/awop-04-05-20260914` | worker-1 |
| AWOP-04-04 | DONE | `coordination/awop-04-04-04-06-20260915` | — |
| AWOP-04-04-D0 | DONE | `coordination/awop-04-04-04-06-20260915` | worker-1 |
| AWOP-04-04-D1 | DONE | `coordination/awop-04-04-04-06-20260915` | worker-1 |
| AWOP-04-06 | DONE | `coordination/awop-04-04-04-06-20260915` | — |
| AWOP-04-06-D0 | DONE | `coordination/awop-04-04-04-06-20260915` | worker-2 |
| AWOP-04-06-D1 | DONE | `coordination/awop-04-04-04-06-20260915` | worker-2 |
| AWOP-04-06-D2 | DONE | `coordination/awop-04-04-04-06-20260915` | worker-2 |
| AWOP-04-07 | DONE | `coordination/awop-04-04-04-06-20260915` | — |
| AWOP-04-07-D0 | DONE | `coordination/awop-04-04-04-06-20260915` | worker-2 |
| AWOP-04-07-D1 | DONE | `coordination/awop-04-04-04-06-20260915` | worker-1 |
| AWOP-04-08 | DONE | `coordination/awop-04-04-04-06-20260915` | — |
| AWOP-04-08-D0 | DONE | `coordination/awop-04-04-04-06-20260915` | worker-1 |
| AWOP-04-08-D1 | DONE | `coordination/awop-04-04-04-06-20260915` | worker-1 |
| AWOP-04-08-D2 | DONE | `coordination/awop-04-04-04-06-20260915` | worker-1 |
| AWOP-04-08-D3 | DONE | `coordination/awop-04-04-04-06-20260915` | worker-1 |
| AWOP-04-09 | DONE | `coordination/awop-04-09-20260916` | — |
| AWOP-04-09-D0 | DONE | `coordination/awop-04-09-20260916` | — |
| AWOP-04-09-D1 | DONE | `coordination/awop-04-09-20260916` | — |
| AWOP-04-10 | DONE | `coordination/awop-04-10-20260917` | — |
| AWOP-04-10-D0 | DONE | `coordination/awop-04-10-20260917` | — |
| AWOP-04-10-D1 | DONE | `coordination/awop-04-10-20260917` | — |
| AWOP-04-10-D2 | DONE | `coordination/awop-04-10-20260917` | — |
| AWOP-04-11 | DONE | `coordination/awop-04-11-20260917` | — |
| AWOP-04-11-D0 | DONE | `coordination/awop-04-11-20260917` | — |
| AWOP-04-11-D1 | DONE | `coordination/awop-04-11-20260917` | — |
| AWOP-04-11-D2 | DONE | `coordination/awop-04-11-20260917` | — |
| AWOP-04-11-D3 | DONE | `coordination/awop-04-11-20260917` | — |
| [AWOP-04-11-R1](./tickets/AWOP-04-11-R1-auto-integration-waiting-ingress.md) | BACKLOG | — | — |
| AWOP-04-12 | DONE | `coordination/awop-04-12-20260917` | — |
| AWOP-04-12-D0 | DONE | `coordination/awop-04-12-20260917` | — |
| AWOP-04-12-D1 | DONE | `coordination/awop-04-12-20260917` | — |
| AWOP-04-12-D2 | DONE | `coordination/awop-04-12-20260917` | — |

## 領域外

- Runner process、Worktree操作、Git実行、Operation Journalは領域05で扱う。
- Human Gate、範囲変更、CancelとCancel Reviewは領域07、MapとBaseline更新処理は領域08で扱う。
- 画面Componentと通信Endpointは領域09、横断E2EとRelease Evidenceは領域12で扱う。
