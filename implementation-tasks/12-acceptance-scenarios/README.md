# 12 受け入れシナリオ

- 対応要件：[12 受け入れシナリオ](../../requirements/12-acceptance-scenarios.md)
- 実装計画：[IP-12](../../implementation-plan.md)
- 標準工数：25人日

この領域では複数領域をまたぐE2E、障害注入、Release Evidenceだけを扱う。各機能のUnit Testと局所Integration Testは各領域チケットへ含める。

2026-12-14に12-07・08は第1フェーズの追加対応を終了し、`DONE` とした。[チケットの終了](../phase-1/PHASE_1.md#第1フェーズで追加対応を終了した項目)によって試験の実施状況や判定は変更しない。

## チケット

| ID | チケット | 人日 | 主な依存 |
| --- | --- | ---: | --- |
| AWOP-12-01 | [要件、AC、Test、Evidence対応表](./tickets/AWOP-12-01-traceability.md) | 3 | AWOP-13-08 |
| AWOP-12-02 | [再現可能なE2E Fixture](./tickets/AWOP-12-02-e2e-fixtures.md) | 4 | AWOP-01、AWOP-02、AWOP-05 |
| ~~AWOP-12-03~~ | ~~[AC Test Registryと自動・手動分類](./tickets/AWOP-12-03-test-registry.md)~~ | 3 | AWOP-12-01 |
| AWOP-12-04 | [同時実行とstale障害注入](./tickets/AWOP-12-04-concurrency-faults.md) | 4 | AWOP-04、AWOP-06、AWOP-07 |
| AWOP-12-05 | [Runner切断、Checkpoint、Cancel試験](./tickets/AWOP-12-05-runner-faults.md) | 4 | AWOP-05、AWOP-07 |
| AWOP-12-06 | [Git Remote変更とReconcile試験](./tickets/AWOP-12-06-git-reconciliation.md) | 3 | AWOP-04、AWOP-05 |
| AWOP-12-07 | [Backup、Security、Egress否定試験](./tickets/AWOP-12-07-security-recovery.md) | 3 | AWOP-09、AWOP-10 |
| AWOP-12-08 | [結果とEvidence Report](./tickets/AWOP-12-08-evidence-report.md) | 1 | AWOP-12-03〜07 |
| **合計** |  | **25** |  |

### AWOP-12-02 分割済み子チケットの着手状況

親Ticketの4人日を、所有Repositoryごとの2人日×2へ分けて実装する。

| Ticket | 所有Repository | 状態 | Group Branch | Worker |
| --- | --- | --- | --- | --- |
| [AWOP-12-02-C0](./tickets/AWOP-12-02-C0-control-plane-fixture.md) | `awop-control-plane` | DONE | `coordination/awop-03-08-07-05-c0-12-02` | — |
| [AWOP-12-02-C1](./tickets/AWOP-12-02-C1-runner-fixture.md) | `awop-runner` | DONE | `coordination/awop-03-08-07-05-c0-12-02` | — |

### AWOP-12-05 受入補完

| Ticket | 所有Repository | 状態 | Group Branch | Worker |
| --- | --- | --- | --- | --- |
| [AWOP-12-05-C0](./tickets/AWOP-12-05-C0-offline-runner-binding.md) | `awop-control-plane` | DONE | `coordination/awop-12-05` | — |
| [AWOP-12-05-R1](./tickets/AWOP-12-05-R1-pr107-critical-database-gate.md) | `awop-control-plane` | DONE | `delivery/awop-12-05-control-plane-20260929` | — |

## 推奨順

AWOP-12-01〜03はPhase 0から準備する。機能完成後に04〜07を並行実行し、08でRelease Candidate単位の結果を固定する。

AWOP-12-04は専用`awop_test`の対象Testが1 pass／0 fail／0 skipで後片付けも成功し、既存Barrier／Version／Event順序の受入Evidenceと照合して`DONE`。AWOP-12-06はLocal bare Remoteの5 Testと関連既存15 Test、実Git差分・Push前後のRemote更新・通知喪失・Integration Confirmationを確認して`DONE`。

AWOP-12-05は`DONE`。Runner側の対象22 Testと承認済み実macOS Network遮断・復旧Testが成功した。AC-07の依存待ちはAWOP-06-06／06-08の受入済みDB Evidenceと照合した。別Runnerへの非移行はAWOP-12-05-C0の専用DB Integration Testで確認した。

AWOP-12-05-R1は`DONE`。C0 Integration Testを毎PR Critical Database Gateへ登録し、`project_automation_settings`のCleanup順序を修正した。更新後run `36458106410`で対象Caseを含む23 pass／0 fail／0 skip、Cleanup完了、Gate成功を確認した。

2026-10-03：AWOP-12-07／12-08はIN_PROGRESS。採用Runner Sourceの既存Secret／Egress局所37件はpass、fail／skip 0。Control Planeの57件を含め、局所結果は横断E2Eの全面受入を代替しない。25 Registry Entryと過去のDONE受入記録を集約し、Candidate未確定・未実行・Evidence欠落の全体GateをNOT ACCEPTEDに維持する。

その後C0のFixture Cleanup修正とCoordinator実DB再確認でIntegration15件もpass、fail／skip 0。69 Migration適用・checksum一致、試験後の世代0と所有Schemaの削除を確認済み。Protocol／Runner局所Buildの各2回一致、Webの2回Build成功・変動出力、Control Plane compiled入口各2回成功と終了後実体のManifestを補助Evidenceへ追記した。実通信・実復旧・同一Candidateの全面受入は未確認で、Registryの結果は変更しない。

## 領域外

- 各機能のUnit Test
- 個別画面のComponent Test
- 不合格を回避するための要件緩和
