# IP-07 競合、範囲変更、Human Gate

- 要件：[07 競合、範囲変更、Human Gate](../../requirements/07-conflict-and-gates.md)
- 実装計画：[IP-07 競合、範囲変更、Human Gate](../../implementation-plan.md#ip-07-競合範囲変更human-gate)
- 標準工数：148人日（P1追補23人日を含む。既存計画125人日）

## チケット

| ID | チケット | 工数 | 依存 |
| --- | --- | ---: | --- |
| AWOP-07-01 | [Version固定Conflict入力](./tickets/AWOP-07-01.md) | 10 | AWOP-08-01、IP-01、IP-03 |
| AWOP-07-02 | [READとWRITEの機械判定](./tickets/AWOP-07-02.md) | 12 | AWOP-07-01、AWOP-08-03 |
| AWOP-07-03 | [判定結果、理由、適用](./tickets/AWOP-07-03.md) | 10 | AWOP-07-02 |

### AWOP-07-03 分割済み子チケット

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-07-03-C0 | [Conflict Decision結果と永続化](./tickets/AWOP-07-03-C0-decision-result-persistence.md) | 4 | AWOP-07-02 | DONE |
| AWOP-07-03-C1 | [Conflict Decision条件付き適用](./tickets/AWOP-07-03-C1-stale-decision-apply.md) | 3 | C0 | DONE |
| AWOP-07-03-C2 | [Eligibility向けConflict契約試験](./tickets/AWOP-07-03-C2-eligibility-contract-tests.md) | 3 | C0、C1 | DONE |
| AWOP-07-03-I1 | [PR CI Test型絞り込み修正](./tickets/AWOP-07-03-I1-pr-ci-type-narrowing.md) | 1 | C0〜C2、PR #82 Typecheck | DONE |
| AWOP-07-03-I2 | [PR CI Migration外部キー整合](./tickets/AWOP-07-03-I2-pr-ci-migration-foreign-keys.md) | 1 | C0〜C2、I1、PR #82 Unit Test | DONE |
| AWOP-07-03-C0-R1 | [Conflict Decision永続化Trust Boundary](./tickets/AWOP-07-03-C0-R1-decision-persistence-trust-boundary.md) | 5 | C0、AWOP-01-04 | DONE |
| AWOP-07-03-C1-R1 | [受領Phase別Atomic Conflict適用](./tickets/AWOP-07-03-C1-R1-receipt-phase-atomic-application.md) | 4 | C1 | DONE |
| AWOP-07-03-C1-R2 | [Conflict Decision適用Restore Generation Fence](./tickets/AWOP-07-03-C1-R2-restore-generation-application-fence.md) | 3 | C0-R1、C1-R1 | DONE |

## PR #77再レビュー追補（2026-09-04）

| Ticket | 内容 | 依存 | 状態 |
| --- | --- | --- | --- |
| [AWOP-07-02-R2](./tickets/AWOP-07-02-R2-pr77-physical-scope-guard.md) | 親Pathの部分coverageを未確定として扱う | C0、R1 | DONE |
| [AWOP-07-02-R4](./tickets/AWOP-07-02-R4-pr77-reservation-repository-scope.md) | Reservation由来context RepositoryをPhysical Scopeから分離 | 07-01-C1、R1 | DONE |
| [AWOP-07-02-R5](./tickets/AWOP-07-02-R5-pr77-semantic-same-repository-target.md) | 同一Repository内の同一semantic WRITEをReviewへ送る | C1、C2、R3 | DONE |
| AWOP-07-04 | [Explore、未登録Repository、Review、Humanの振り分け](./tickets/AWOP-07-04.md) | 10 | AWOP-07-03、IP-04 |
| AWOP-07-05 | [FIFOと再判定](./tickets/AWOP-07-05.md) | 8 | AWOP-07-03、AWOP-06-05 |
| AWOP-07-06 | [Conflict ReviewとSupervisor連携](./tickets/AWOP-07-06.md) | 10 | AWOP-07-04、IP-04 |
| AWOP-07-07 | [Human Gate lifecycle](./tickets/AWOP-07-07.md) | 14 | AWOP-07-06、IP-02 |
| AWOP-07-08 | [Blockerと回復手順](./tickets/AWOP-07-08.md) | 8 | AWOP-07-05、AWOP-07-07 |
| AWOP-07-09 | [実行中の範囲追加](./tickets/AWOP-07-09.md) | 9 | AWOP-07-07、AWOP-05-09、IP-04 |
| AWOP-07-10 | [異なる責務の子Task分割](./tickets/AWOP-07-10.md) | 6 | AWOP-07-06、IP-03、IP-04 |
| AWOP-07-11 | [Cancel状態機械とCancel Review](./tickets/AWOP-07-11.md) | 14 | AWOP-07-08、AWOP-05-09、AWOP-06-06、IP-04 |
| AWOP-07-12 | [Remote Close、Delete、Revertとstale障害試験](./tickets/AWOP-07-12.md) | 37 | AWOP-07-11、IP-04 Finalizer |
| **合計** |  | **148** |  |

### AWOP-07-12 P1追補（2026-09-17）

既存C0〜C2は純粋な契約・Mock・Fixture範囲の`DONE`を維持するが、親AC-18と`requirements/07-conflict-and-gates.md` §12.5の本番Runtime統合は未完了である。PR `awop-control-plane#56`はP1 Evidence受入までMerge保留とする。

| Ticket | 内容 | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| [AWOP-07-12-R2](./tickets/AWOP-07-12-R2-authoritative-remote-target-binding.md) | server-owned Remote target bindingと永続識別子 | 4 | C0、C1、AWOP-07-11、IP-04、AWOP-09-02 | DONE |
| [AWOP-07-12-R1](./tickets/AWOP-07-12-R1-cancel-review-durable-remote-handoff.md) | CANCEL決定のdurable Remote handoff | 4 | R2、AWOP-05-05、AWOP-05-06、AWOP-05-09、AWOP-09-02 | DONE |
| [AWOP-07-12-R3](./tickets/AWOP-07-12-R3-close-delete-ordering.md) | Close確認後だけDeleteを許可するsequencer | 5 | R1、R2、C0 | DONE |
| [AWOP-07-12-R5](./tickets/AWOP-07-12-R5-integrated-cancel-revert-binding.md) | 統合済みCancelのRevert bindingとpost-Revert Evidence | 5 | R1、R2、C1、IP-04、AWOP-09-02 | DONE |
| [AWOP-07-12-R4](./tickets/AWOP-07-12-R4-atomic-cancel-terminal.md) | Remote確認後のatomic Cancel terminal transaction | 5 | R3、R5、AWOP-07-11、AWOP-06-06、AWOP-09-02 | DONE |

実行順`R2 → R1 → (R3 ∥ R5) → R4`は完了した。P1追補は23人日で、元の標準工数125人日に追加した計画工数148人日を維持する。各Ticketは最大5人日、非重複Write Scope、専用DB／CI／Traceability Gateで受入済みである。

### AWOP-07-12 レビュー追補

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-07-12-R6 | [Production Remote Cancel Transportレビュー追補](./tickets/AWOP-07-12-R6-production-remote-cancel-transport.md) | 5 | AWOP-07-12-C0〜C2、AWOP-05-02、AWOP-05-03、AWOP-05-05 | IN_PROGRESS |

### AWOP-07-05 分割済み子チケットの着手状況

| Ticket | 状態 | Group Branch | Worker |
| --- | --- | --- | --- |
| AWOP-07-05-C0 | DONE | `coordination/awop-03-08-07-05-c0-12-02` | — |
| AWOP-07-05-C1 | DONE | `coordination/awop-03-08-07-05-c0-12-02` | — |

## 推奨順

1. AWOP-08-01のMapとEvidence Schemaを受け、AWOP-07-01からAWOP-07-03をIP-07Aとして先行する。
2. IP-07AをAWOP-06-01へ渡し、Task受領Transactionと結合する。
3. AWOP-07-04からAWOP-07-06で、機械判定では決められない入力の行き先を閉じる。
4. AWOP-07-07とAWOP-07-08でHuman GateとBlockerを実装する。
5. AWOP-07-09とAWOP-07-10を並行し、最後にAWOP-07-11、AWOP-07-12でCancelを閉じる。

IP-07AはVersion固定した入力に対する副作用のない判定までとし、IP-06より先に提供する。受領や再開へ判定を適用する時は、IP-06がDB上の最新Versionを再確認する。

## 領域外

- Supervisor、Explore Worker、Finalizerの役割実装はIP-04で扱う。IP-07は構造化した依頼と結果を使う。
- Map、Analyzer、Task Impactの生成はIP-08で扱う。
- Human Gate、Blocker、Cancel Reviewの画面ComponentはIP-09で扱う。
- 複数領域をまたぐ競合、Cancel、Remote操作の公開判定E2EはIP-12で扱う。
