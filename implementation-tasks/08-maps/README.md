# IP-08 MapとRepository解析

- 要件：[08 MapとRepository解析](../../requirements/08-maps.md)
- 実装計画：[IP-08 MapとRepository解析](../../implementation-plan.md#ip-08-mapとrepository解析)
- 標準工数：80人日

## チケット

| ID | チケット | 工数 | 依存 |
| --- | --- | ---: | --- |
| AWOP-08-01 | [MapとEvidenceの最小Schema](./tickets/AWOP-08-01.md) | 10 | IP-01 |
| AWOP-08-02 | [Generic AnalyzerのDirectory、File、Diff解析](./tickets/AWOP-08-02.md) | 10 | AWOP-08-01、AWOP-05-07 |
| AWOP-08-03 | [Analyzer変更案とPrivacy境界](./tickets/AWOP-08-03.md) | 6 | AWOP-08-02、AWOP-05-05 |
| AWOP-08-04 | [Version 0、初期解析、Draft確定](./tickets/AWOP-08-04.md) | 8 | AWOP-08-03、IP-02 |
| AWOP-08-05 | [Impact Map関連付けとSupervisor契約](./tickets/AWOP-08-05.md) | 10 | AWOP-08-04、IP-04 |
| AWOP-08-06 | [Task Impact lifecycle](./tickets/AWOP-08-06.md) | 8 | AWOP-08-05、IP-04 |
| AWOP-08-07 | [Remote統合後の増分更新](./tickets/AWOP-08-07.md) | 10 | AWOP-08-06、IP-04 |
| AWOP-08-08 | [Node identityとlifecycle](./tickets/AWOP-08-08.md) | 8 | AWOP-08-04、AWOP-08-07 |
| AWOP-08-09 | [Map Change Approval、Version競合、領域内E2E](./tickets/AWOP-08-09.md) | 10 | AWOP-08-07、AWOP-08-08、AWOP-07-07 |
| **合計** |  | **80** |  |

## 分割済み子チケット

AWOP-08-01は親の10人日をC0〜C2へ分ける。子チケットの人日は親の内訳であり、領域合計へ二重計上しない。

| 親 | 子 | 人日 | 子の依存 |
| --- | --- | ---: | --- |
| AWOP-08-01 | [AWOP-08-01-C0](./tickets/AWOP-08-01-C0-map-schema-contract.md) | 4 | AWOP-01-04、AWOP-01-14、AWOP-01-15、AWOP-01-16 |
| AWOP-08-01 | [AWOP-08-01-C1](./tickets/AWOP-08-01-C1-map-domain-constraints.md) | 3 | AWOP-08-01-C0 |
| AWOP-08-01 | [AWOP-08-01-C2](./tickets/AWOP-08-01-C2-map-integrity-gate.md) | 3 | AWOP-08-01-C0、AWOP-08-01-C1 |

## 推奨順

1. AWOP-08-01からAWOP-08-03をIP-08Aとして先行し、File単位のMap入力をIP-07Aへ渡す。
2. IP-07Aが機械判定契約を閉じた後、IP-06の受領Transactionへ接続する。
3. AWOP-08-04でVersion 0からBaseline Draft確定までを実装する。
4. AWOP-08-05とAWOP-08-06でImpact MapとTask ImpactをWorkflowへ接続する。
5. AWOP-08-07とAWOP-08-08を実装し、AWOP-08-09で例外承認と領域内の一連試験を閉じる。

IP-08AはDirectory、File、Git差分までのGeneric Analyzerを先行提供する。追加AnalyzerやAIによる意味推定がなくても、IP-07AとIP-06がFile単位の判定を利用できる状態にする。

## 領域外

- SupervisorとWorker role、検証Snapshot、FinalizerはIP-04で扱う。
- Conflict EngineとHuman Gate lifecycleはIP-07で扱う。
- Map閲覧、Draft確認、Map Change Approvalの画面ComponentはIP-09で扱う。
- 複数領域をまたぐDemo三回連続と公開判定E2EはIP-12で扱う。
