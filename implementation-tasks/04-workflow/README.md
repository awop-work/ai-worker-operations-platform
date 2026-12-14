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
| [AWOP-04-11-R1](./tickets/AWOP-04-11-R1-auto-integration-waiting-ingress.md) | DONE | — | — |
| AWOP-04-12 | DONE | `coordination/awop-04-12-20260917` | — |
| AWOP-04-12-D0 | DONE | `coordination/awop-04-12-20260917` | — |
| AWOP-04-12-D1 | DONE | `coordination/awop-04-12-20260917` | — |
| AWOP-04-12-D2 | DONE | `coordination/awop-04-12-20260917` | — |

## 通常Workflowの接続（2026-10-08）

利用者の依頼により、[AWOP-04-13](./tickets/AWOP-04-13-production-workflow-continuity.md)でTask作成からDONEまでの通常経路接続と一連の動作検証を進める。既存の受入履歴を未接続の根拠だけで変更せず、現在Sourceの実接続と不足を照合する。

| Ticket | 成果 | 状態 |
| --- | --- | --- |
| [AWOP-04-13-C0](./tickets/AWOP-04-13-C0-control-plane-paths.md) | Control Plane接続範囲 | DONE |
| [AWOP-04-13-R0](./tickets/AWOP-04-13-R0-runner-paths.md) | Runner接続範囲 | DONE |
| [AWOP-04-13-V0](./tickets/AWOP-04-13-V0-continuity-validation.md) | 通常経路の結合検証準備 | DONE |
| [AWOP-04-13-X0](./tickets/AWOP-04-13-X0-execution-result-review.md) | 追加Codexによる実行結果の独立Review | DONE |

当初は調査を並行し、結果から実装と結合試験の範囲を決めた。Backup／S3・運用Alert・Workflow図・外部サービス操作は対象外。

2026-12-14に親と子25件がすべて `DONE` になった。V1の結合試験は受け入れ済み。C5の計画見直しとC2の再開・再試行は[第2フェーズで検証する](../phase-1/PHASE_1.md#第2フェーズへの引き継ぎ)。[子チケット一覧](./tickets/AWOP-04-13-production-workflow-continuity.md#子ticket)

## 既存の領域外

- Runner process、Worktree操作、Git実行、Operation Journalは領域05で扱う。
- Human Gate、範囲変更、CancelとCancel Reviewは領域07、MapとBaseline更新処理は領域08で扱う。
- 画面Componentと通信Endpointは領域09、横断E2EとRelease Evidenceは領域12で扱う。

## 完了状態の同期（2026-10-07）

利用者の完了確認により、AWOP-04-11-R1をDONEへ同期した。過去の日付付き未完了記録は当時の履歴であり、現在の残作業として扱わない。

[P2](./tickets/AWOP-04-13-P2-task-worktree-identity.md)はDONE。既存Worktree名を維持する共有導出をProtocolで実装し、C1／R1のSTART契約を揃える。

[P3](./tickets/AWOP-04-13-P3-checkpoint-proof-contract.md)はDONE（調査・提案のみ）。Host-only Checkpoint証拠のproducer／Server独立照合と最小Source Scopeを確定する。

[P4](./tickets/AWOP-04-13-P4-checkpoint-receipt-contract.md)はDONE。Host観測とServer認証・正本照合を分離したCheckpoint Receiptを公開契約へ接続する。

[R2](./tickets/AWOP-04-13-R2-host-checkpoint-receipt.md)はDONE。Runner Hostの実Checkpoint保存・read-back、停止ResultへのP4 Receipt配送と再送を局所検証で受け入れた。CP保存／復旧と通常OS／親のDONE検証は継続する。

[C3](./tickets/AWOP-04-13-C3-checkpoint-receipt-persistence.md)はDONE。P4 Receiptと保存済み停止Result・現在DB正本の照合、Metadataの原子的保存を実DB6ケースと局所検証で受け入れた。通常hookの結合検証はC1が継続する。

[C4](./tickets/AWOP-04-13-C4-initial-plan-workflow-admission.md)はDONE。初期Task PlanからPlanned Impact・実Conflict・Admission Policy付きQueue登録と通常Factory注入を確認し、実DB25件成功で受入済み。一連DONE検証はV1で継続する。

[C1](./tickets/AWOP-04-13-C1-result-continuation.md)はDONE。工程結果からの正式継続と通常Checkpoint発行・Receipt保存を受入済み。実DBの4停止分岐と再送・rollbackが成功。一連DONE、再承認後handoff、通常Map入口、実AI／Production OSは別の未達として保持する。

[P5](./tickets/AWOP-04-13-P5-approved-plan-impact-contract.md)はDONE。公開Plan parserのplannedImpactを整合し、CP／Runnerの実依存へ63fileを配置・hash確認済み。生成指示と利用側parserの共有化、実DB Plan受理は後続で確認する。

[C7](./tickets/AWOP-04-13-C7-assigned-task-self-receipt.md)はDONE。Admin割当後の本人受領、否定・並行・rollbackの実DB5件と型Gate成功で受入済み。固定成果物をV1へ引き渡す。

[X1](./tickets/AWOP-04-13-X1-handoff-prerequisite-review.md)はDONE。追加ペインのSourceレビューで通常Checkpoint、Requester再承認、初期Baselineの追加producer不足を確認した。実装／実行成功は別Ticketで検証する。

[R3](./tickets/AWOP-04-13-R3-normal-checkpoint-command.md)はDONE。通常CheckpointとP1中断結果のHost保存／再送を受入済み。CP Outboxとの結合はC1で継続する。

[C6](./tickets/AWOP-04-13-C6-initial-impact-baseline.md)はDONE。Taskless意味提案の正規Admin確定と同一Version保存、参照保持の実DB回帰まで受入。実Ownerモデル／Production OSは未検証として保持する。

[C5](./tickets/AWOP-04-13-C5-reapproved-task-plan-handoff.md)は第2フェーズへの引き継ぎにより `DONE`。依頼者の再承認後に担当者が停止Taskの計画を見直す処理は17-11で追跡する。

[C8](./tickets/AWOP-04-13-C8-finalizer-continuation-jsonb.md)はDONE。V1で実COMMIT後のPUSHが出ないJSONB継続digest境界を最小修正する。V1の正常／Remote未確認2ケースで結合受入する。

[C9](./tickets/AWOP-04-13-C9-finalizer-audit-continuation.md)はDONE。COMMIT後の監査保存だけによる継続停止を最小修正し、V1の最後の2ケースへ渡す。監査保存の完成度を理由に機能を止めない利用者指示を反映する。

[C10](./tickets/AWOP-04-13-C10-review-integration-observation.md)はDONE。手動WAITING APIのguardを保ち、REVIEW Taskの通常Remote統合観測を接続する。V1の最後の正常DONEケースへ渡す。

[C11](./tickets/AWOP-04-13-C11-disabled-finalizer-audit-tests.md)はDONE。C9で監査保存を止めた影響がある既存2Testだけを整合し、optional auditEventの型エラーと古い保存期待を片付ける。

2026-10-09現在: R1は差分・型・関連Unit・実process18件を確認し正式受入DONE。今回の正常経路はRootがHTTP200／DONEまで実証した。V1の旧attemptは工程前preflightで停止したReportを回収し、業務BLOCKEDへ変更していない。C2／C5は次フェーズの未完了Scopeを保持する。[Phase 1引渡し](../../archive/handoffs/task-workflow-phase1-delivery-20261009.md)に結果を記録する。
