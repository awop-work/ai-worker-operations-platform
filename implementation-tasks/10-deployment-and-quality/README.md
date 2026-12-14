# 10 デプロイと非機能要件

[AWOP-10-35-C4](./tickets/AWOP-10-35-C4-protocol-state-contracts.md)は初期解析・会話・CLI Taskのowner整理を正式受入済み。190 Test・配布物・公開互換性・独立レビュー・3 Consumer型検査を確認した。C2のCI重複Compiler整理も最終Sourceで受入済み。[C5](./tickets/AWOP-10-35-C5-runner-installed-vm-boundary.md)はRunnerのInstalled VM capabilityと停止観測の所有者整理を正式受入済み。30対象Testと厳密比較・独立レビューを確認した。[C6](./tickets/AWOP-10-35-C6-runner-finalizer-outcome.md)のFinalizer分類整理も対象33 Test・生成物照合・独立レビュー後に正式受入済み。

[C7](./tickets/AWOP-10-35-C7-control-plane-cancel-decision.md)の判断集約と、C8〜C15の認可、Web入力、DBテストの所有権整理を受け入れた。

## 2026-10-22 CI改善

[AWOP-10-35](./tickets/AWOP-10-35-ci-optimization.md)の子チケット全21件を受け入れた。2026-12-14に第1フェーズの追加対応を終了し、親も `DONE` とした。[子チケットの受け入れ記録](../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261118T080535Z-coordinator-acceptance.md)

## 2026-10-02 Runtime潜在バグ調査

[AWOP-10-34](./tickets/AWOP-10-34-runtime-bug-audit.md)は利用者依頼による4 Runtimeのread-only調査。状態はDONE。一般バグとセキュリティ重点調査の6子Reportを受入し、[総合結果](../../research/audits/2026-10-02/README.md)へ優先度・Evidence・未検証領域を記録した。Branchは`coordination/awop-10-32-runtime-audit-20261002`。製品コード修正・外部接続は含まない。

| 子Ticket | 対象 | 状態 | 担当 |
| --- | --- | --- | --- |
| [AWOP-10-34-C1](./tickets/AWOP-10-34-C1-control-plane-runtime-bug-audit.md) | Control Plane | DONE | worker-1 |
| [AWOP-10-34-C2](./tickets/AWOP-10-34-C2-web-runtime-bug-audit.md) | Web | DONE | worker-2 |
| [AWOP-10-34-C3](./tickets/AWOP-10-34-C3-runner-protocol-runtime-bug-audit.md) | Runner・Protocol | DONE | worker-3 |
| [AWOP-10-34-C4](./tickets/AWOP-10-34-C4-control-plane-security-audit.md) | Control Plane Security | DONE | worker-1 |
| [AWOP-10-34-C5](./tickets/AWOP-10-34-C5-web-security-audit.md) | Web Security | DONE | worker-2 |
| [AWOP-10-34-C6](./tickets/AWOP-10-34-C6-runner-protocol-security-audit.md) | Runner・Protocol Security | DONE | worker-2（初回worker-3） |

- 対応要件：[10 デプロイ構成と非機能要件](../../requirements/10-deployment-and-quality.md)
- 実装計画：[IP-10](../../implementation-plan.md)
- 標準工数：75人日

5人日を超えるチケットは親チケットである。着手時に1〜5人日の子チケットへ分割する。RPOはB-04 Revision 2で最大12時間と確定済みで、RTO、容量、性能、Alertの未承認値は実測・Decision前に固定しない。B-07 Revision 3は、KAGOYA CLOUD VPS、Porkbun `awop.app`、Amazon S3 Standard東京（`ap-northeast-1`）のBackup条件（Block Public Access、SSE-S3、TLS、最小権限IAM、既存Application側AES-256-GCM送信前暗号化、料金確認）を承認済みとするが、契約、Resource作成、Credential発行、Backup Data送信、外部設定変更は別途明示承認が必要である。

## チケット

[AWOP-10-33](./tickets/AWOP-10-33-runner-initial-install-rollback.md) はRunner #45の追加レビューで検出した初回CLI導入の起動失敗rollback修正。2026-10-03の利用者完了確認により、状態は `DONE`。旧CI未確認の記述は過去時点の履歴として保持する。

[AWOP-10-32](./tickets/AWOP-10-32-pr-review-corrections.md) は配布・Session変更のPRレビュー修正と統合検証。状態は `DONE`。

[AWOP-10-31](./tickets/AWOP-10-31-worker-notification-submit.md) は固定Workerの完了通知の自動送信を修正する開発用Tooling Ticket。状態は `DONE`、Branchは `coordination/worker-notification-fix-20261002`、担当はworker-1。型検査・Transport Test 9件・指示リンク・help・差分確認に成功し、既存Sessionでの完了通知の自動到着を確認済み。追加の利用者指示による引渡し先はローカルmain。Push／PRは未実施。

[AWOP-10-10-R3](./tickets/AWOP-10-10-R3-main-local-startup-integration.md) は最新mainとR2の起動修正を統合する追補。状態は `DONE`。

[AWOP-10-10-R4](./tickets/AWOP-10-10-R4-develop-local-startup-integration.md) は受入済みローカル起動修正を最新developへ統合する追補。状態は `DONE`。対象Unit 18件、型検査2種、変更Path Lint、Cold起動とHealth 200、Webコンパイルを確認済み。HTTP loopbackでWeb／APIを起動し、HTTPS専用Runnerは利用不可にする境界を維持する。差分は専用Branchにあり、Commit／Push／PRは未実施。

ローカル開発の起動不整合を [AWOP-10-10-R2](./tickets/AWOP-10-10-R2-local-development-startup.md) で修正し、局所検証と実Health 200を確認して `DONE`。HTTP開発時のRunnerは利用不可とし、RunnerのHTTPS必須条件を維持する。

| ID | チケット | 人日 | 主な依存 |
| --- | --- | ---: | --- |
| AWOP-10-01 | [Staging、Caddy、TLS](./tickets/AWOP-10-01-staging-tls.md) | 8 | AWOP-01-01、B-07 |
| AWOP-10-02 | [再現可能なDeployとMigration](./tickets/AWOP-10-02-deploy-migrations.md) | 8 | AWOP-01-03、AWOP-10-01 |
| AWOP-10-03 | [DBとArtifactの整合Backup](./tickets/AWOP-10-03-consistent-backups.md) | 10 | AWOP-09-08、AWOP-13-07 |
| AWOP-10-04 | [Restore世代と旧認証の失効](./tickets/AWOP-10-04-restore-generation.md) | 10 | AWOP-01-04、AWOP-10-03 |
| AWOP-10-05 | [Runner再認証と状態照合](./tickets/AWOP-10-05-runner-reconciliation.md) | 8 | AWOP-05-09、AWOP-10-04 |
| AWOP-10-06 | [RollbackとMigration障害](./tickets/AWOP-10-06-rollback.md) | 8 | AWOP-10-02 |
| AWOP-10-07 | [Metrics、Alert、秘密非記録](./tickets/AWOP-10-07-observability.md) | 7 | AWOP-09-10、AWOP-13-07 |
| AWOP-10-08 | [負荷境界のコード検証](./tickets/AWOP-10-08-capacity-test.md) | 8 | AWOP-10-01、AWOP-13-07 |
| AWOP-10-09 | [Security、Recovery試験と技術Runbook](./tickets/AWOP-10-09-security-recovery.md) | 8 | AWOP-10-03〜08 |
| **合計** |  | **75** |  |

## 復旧試験の状況

2026-12-14に[復旧試験の親と子2件](./tickets/AWOP-10-09-security-recovery.md#分割済み子チケット)を `DONE` にした。C0の実環境での復旧演習は[第2フェーズへ引き継いだ](../phase-1/PHASE_1.md#第2フェーズへの引き継ぎ)。C1の第三者再現は追加対応を終了した。

## 着手状況（2026-09-15）

2026-10-03：AWOP-10-09とC0はIN_PROGRESS。非DB Security／旧世代拒否57件に加え、Fixture Cleanup修正後の既存Integration15件はpass、fail／skip 0。専用隔離DBの69 Migration適用・checksum一致とCleanupを確認した。実復旧・RPO／RTOは未確認で、実Backup／復元は10月9日後の延期を維持する。C1の実再現と親の全体受入は残る。

| Ticket | 状態 | Group Branch | Worker |
| --- | --- | --- | --- |
| AWOP-10-03 | DONE | `coordination/awop-10-03` | — |
| AWOP-10-03-C0 | DONE | `coordination/awop-10-03` | worker-3 |
| AWOP-10-03-C1 | DONE | `coordination/awop-10-03` | — |
| AWOP-10-07 | DONE | `coordination/awop-10-07-20260914` | — |
| AWOP-10-07-C0 | DONE | `coordination/awop-10-07-20260914` | worker-2 |
| AWOP-10-07-C1 | DONE | `coordination/awop-10-07-20260914` | worker-1 |
| AWOP-10-20 | DONE | `coordination/awop-implementation-maintainability-20260914` | worker-1 |
| AWOP-10-21 | DONE | `coordination/awop-implementation-maintainability-20260914` | worker-2 |
| AWOP-10-22 | DONE | `coordination/awop-implementation-maintainability-20260914` | worker-3 |
| AWOP-10-23 | DONE | `coordination/awop-implementation-maintainability-20260914` | worker-1 |
| AWOP-10-24 | DONE | `coordination/awop-implementation-maintainability-20260914` | worker-1 |
| AWOP-10-25 | DONE | `coordination/awop-implementation-maintainability-20260914` | worker-2 |
| AWOP-10-26 | DONE | `coordination/awop-implementation-maintainability-20260914` | worker-1 |
| AWOP-10-27 | DONE | `coordination/awop-implementation-maintainability-20260914` | worker-2 |
| AWOP-10-28 | DONE | `coordination/awop-implementation-maintainability-20260914` | — |
| AWOP-10-28-C0 | DONE | `coordination/awop-implementation-maintainability-20260914` | worker-1 |
| AWOP-10-28-C1 | DONE | `coordination/awop-implementation-maintainability-20260914` | worker-2 |
| AWOP-10-29 | DONE | `coordination/awop-implementation-maintainability-20260914` | — |
| AWOP-10-29-C0 | DONE | `coordination/awop-implementation-maintainability-20260914` | worker-1 |
| AWOP-10-29-C1 | DONE | `coordination/awop-implementation-maintainability-20260914` | worker-3 |
| AWOP-10-29-C2 | DONE | `coordination/awop-implementation-maintainability-20260914` | worker-3 |
| AWOP-10-29-C3 | DONE | `coordination/awop-implementation-maintainability-20260914` | worker-2 |
| AWOP-10-30 | DONE | `coordination/awop-implementation-maintainability-20260914` | — |
| AWOP-10-30-C0 | DONE | `coordination/awop-implementation-maintainability-20260914` | worker-1 |
| AWOP-10-30-C1 | DONE | `coordination/awop-implementation-maintainability-20260914` | worker-2 |
| AWOP-10-30-C2 | DONE | `coordination/awop-implementation-maintainability-20260914` | worker-3 |
| AWOP-10-30-R1 | DONE | `coordination/awop-implementation-maintainability-20260914` | worker-1 |

### AWOP-10-03 PR #96 Review修正 Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-10-03-R1 | [PR #96 実データBackup Capture境界](./tickets/AWOP-10-03-R1-pr96-capture-boundary.md) | 5 | C0、C1、AWOP-09-08、B-04、B-07 | DONE |
| AWOP-10-03-R2 | [PR #96 Backup Payload整合検査と手動Restore](./tickets/AWOP-10-03-R2-pr96-recovery-payload.md) | 5 | R1 | DONE |
| AWOP-10-03-R3 | [PR #96 Fresh DB Migration／Table Definition Gate](./tickets/AWOP-10-03-R3-pr96-migration-table-gate.md) | 2 | R1 | DONE |
| AWOP-10-03-R4 | [PR #96 Capture provenanceと外部Data Scopeの修正](./tickets/AWOP-10-03-R4-pr96-capture-provenance-data-scope.md) | 4 | R1、R2、R3、AWOP-09-08、AWOP-13-07、B-04、B-07 | DONE |
| AWOP-10-03-R5 | [PR #96 RetentionのCAPTURED境界修正](./tickets/AWOP-10-03-R5-pr96-retention-captured-boundary.md) | 2 | C0、C1、R1〜R4、AWOP-09-08、AWOP-13-07、B-04、B-07 | DONE |

### B-04 Revision 2 Backup追補

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-10-03-R6 | [12時間cadence・5成功世代保持](./tickets/AWOP-10-03-R6-b04-r2-backup-cadence-retention.md) | 1 | C0、C1、R1〜R5、AWOP-13-21、B-04 Revision 2、B-07 Revision 2 | DONE |

### AWOP-10-07 PR #24レビュー修正 Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-10-07-R1 | [PR #24 Retry／Stale累積カウンタ契約と閾値Test](./tickets/AWOP-10-07-R1-pr24-retry-stale-counter-aggregation.md) | 3 | C0、C1、AWOP-13-07、PR #24レビュー指摘 | DONE |

## 分割済み子チケット

子チケットの人日は親チケットの内訳であり、領域合計へ二重計上しない。AWOP-10-01はB-07承認値の構成・価格・Data配置・Domain条件を確認し、外部Resource作成の個別承認が揃うまで実環境へ着手しない。

| 親 | 子 | 人日 | 子の依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-10-01 | [AWOP-10-10](./tickets/AWOP-10-10-staging-https-entry.md) | 4 | AWOP-01-01、B-07 | DONE |
| AWOP-10-07 | [AWOP-10-07-C0](./tickets/AWOP-10-07-C0-safe-metrics-labels.md) | 4 | 親の先行依存 | DONE |
| AWOP-10-07 | [AWOP-10-07-C1](./tickets/AWOP-10-07-C1-alert-runbook-thresholds.md) | 3 | C0 | DONE |
| AWOP-10-01 | [AWOP-10-11](./tickets/AWOP-10-11-staging-services.md) | 4 | AWOP-10-10、B-07 | DONE |
| AWOP-10-02 | [AWOP-10-02-C0](./tickets/AWOP-10-02-C0-deploy-sequence-contract.md) | 4 | 親の先行依存 | DONE |
| AWOP-10-02 | [AWOP-10-02-C1](./tickets/AWOP-10-02-C1-migration-upgrade-failure-tests.md) | 4 | C0 | DONE |

W25ローカルStaging開始Gateの合成DB Credential生成ミスは[AWOP-10-10-R1](./tickets/AWOP-10-10-R1-local-auth-startup-gate.md)で解消し、`DONE`。Web→Control Planeの実疎通、W25開始Gate、外部StagingのHTTPS入口は[AWOP-10-10](./tickets/AWOP-10-10-staging-https-entry.md)で確認して`DONE`。実StagingのDB接続、Artifact I/O、非公開境界、通常再起動を[AWOP-10-11](./tickets/AWOP-10-11-staging-services.md)で確認し、親AWOP-10-01まで受け入れた。

[AWOP-10-02](./tickets/AWOP-10-02-deploy-migrations.md)はC0／C1の実差分、局所Clean／Upgrade／失敗Test、専用DBの前進Migration、Staging Run `36495462451`の成功記録とHealthを照合し、親まで`DONE`。

[AWOP-10-06-C0](./tickets/AWOP-10-06-C0-rollback-policy-backup.md)はRollback判断と非互換Migration前Backup Gate、[AWOP-10-06-C1](./tickets/AWOP-10-06-C1-rollback-exercise-audit.md)は局所異常注入でのHealth・Schema・Auditと通常Staging Deployを確認し、ともに`DONE`。親[AWOP-10-06](./tickets/AWOP-10-06-rollback.md)も`DONE`。実Stagingでの故障注入は運用者の受入判断により対象外とし、実施済みとは記録しない。

[AWOP-10-08-C0](./tickets/AWOP-10-08-C0-load-data-metrics.md)と[C1](./tickets/AWOP-10-08-C1-soak-capacity-decision.md)は、専用DBの非Skip成功Evidence、対象Typecheck・Lint、既存Backup Testを照合して`DONE`。親[AWOP-10-08](./tickets/AWOP-10-08-capacity-test.md)もコード契約として受け入れた。運用担当の2026-09-29の判断により、実VPSのSoak・再起動・Memory圧迫・2 GB／4 GB容量判定は受け入れ条件から外した。B-09と実VPSの容量合否は未決定で、Production開始のGateを維持する。

[AWOP-10-08-R1](./tickets/AWOP-10-08-R1-current-main-integration.md)は、受入済みコードを現行Control Planeの認証Runtimeと統合してPRへ運ぶ後続作業である。親の標準工数に二重計上せず、実機容量の判定も行わない。

[AWOP-10-08-R2](./tickets/AWOP-10-08-R2-pr112-ci-regressions.md)は、Control Plane PR #112の現行main統合回帰を修正して`DONE`。最終Headの通常Checkと必須DB Gateが成功した。親の標準工数に二重計上せず、実VPS容量判定は追加しない。

## 継続的Repository衛生

次のFollow-upは、Productの容量制御や本番監視ではなく、Repositoryの変更を定期的に確認する開発運用補助である。領域合計とW1本体の実行順には二重計上しない。

| ID | チケット | 人日 | 主な依存 |
| --- | --- | ---: | --- |
| AWOP-10-12 | [Repositoryファイルサイズの定期チェック](./tickets/AWOP-10-12-file-size-hygiene.md) | 1 | なし |
| AWOP-10-13 | [Agent Runtime隔離Test修正](./tickets/AWOP-10-13-agent-runtime-test-isolation.md) | 1 | なし |
| AWOP-10-14 | [W2 Spike／TestのTypeScript移行](./tickets/AWOP-10-14-w2-spike-typescript-migration.md) | 2 | AWOP-05-01-P1〜P3、AWOP-13-05 |
| AWOP-10-15 | [Repository全体のJavaScript排除／TypeScript移行](./tickets/AWOP-10-15-repository-typescript-migration.md) | 8 | AWOP-10-14 |
| ~~AWOP-10-16~~ | ~~[Repository import alias統一](./tickets/AWOP-10-16-import-alias-standardization.md)~~ | 2 | なし |
| AWOP-10-18 | [Repository構成と保守性の整理](./tickets/AWOP-10-18-repository-hygiene.md) | 5 | AWOP-10-12、AWOP-10-15-P4 |
| AWOP-10-19 | [不要なTest Caseの重複整理](./tickets/AWOP-10-19-test-case-pruning.md) | 3 | AWOP-10-18 |
| AWOP-10-20 | [Baseline／Analysis Binding Repository境界整理](./tickets/AWOP-10-20-baseline-repository-boundary.md) | 2 | AWOP-08-04-R4、AWOP-10-18-C3-R4 |
| AWOP-10-21 | [Artifact RepositoryのLifecycle／Cleanup境界整理](./tickets/AWOP-10-21-artifact-repository-boundary.md) | 2.5 | AWOP-09-08-R11、AWOP-10-18-C3-R4 |
| AWOP-10-22 | [Runner Task Execution入力境界整理](./tickets/AWOP-10-22-task-execution-input-boundary.md) | 2 | AWOP-05-08-I1-R5、AWOP-10-18-C3-R4 |
| AWOP-10-23 | [Baseline／Analysis実装の残存責務分離](./tickets/AWOP-10-23-baseline-analysis-residual-boundary.md) | 3 | AWOP-10-20、AWOP-10-18-C3-R4 |
| AWOP-10-24 | [Artifact実装の残存Lifecycle責務分離](./tickets/AWOP-10-24-artifact-residual-boundary.md) | 3 | AWOP-10-21、AWOP-10-18-C3-R4 |
| AWOP-10-25 | [Task Execution実装の残存Lifecycle責務分離](./tickets/AWOP-10-25-task-execution-residual-boundary.md) | 2 | AWOP-10-22、AWOP-10-18-C3-R4 |
| AWOP-10-26 | [Artifact入力／Mappingの残存責務分離](./tickets/AWOP-10-26-artifact-input-mapping-residual-boundary.md) | 2 | AWOP-10-21、AWOP-10-18-C3-R4 |
| AWOP-10-27 | [Runner Task Execution入力／Gateの残存責務分離](./tickets/AWOP-10-27-task-execution-input-gate-residual-boundary.md) | 2 | AWOP-10-25、AWOP-10-18-C3-R4 |
| AWOP-10-28 | [製品システム要件外テストの削除追補](./tickets/AWOP-10-28-non-system-test-removal-followup.md) | 2 | AWOP-13-12、AWOP-10-13、AWOP-10-15-P1、AWOP-10-16、AWOP-10-19 |
| AWOP-10-29 | [Product機能保証の最小Test集合への整理](./tickets/AWOP-10-29-minimum-product-test-set.md) | 8 | AWOP-10-19〜10-28-C1 |
| AWOP-10-30 | [最小Test集合の追加縮減](./tickets/AWOP-10-30-minimum-test-second-pass.md) | 5 | AWOP-10-29 |
### AWOP-10-30 PR #27 CI修正 Follow-up

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-10-30-R1 | [PR #27 Worker Result Fixture整合](./tickets/AWOP-10-30-R1-control-plane-pr27-ci-fixture-contract.md) | 1 | AWOP-10-30-C0、AWOP-04-05-D0〜D2、PR #27 CI失敗 | DONE |

AWOP-10-18は、次の子チケットへ分割して実行する。子チケットの人日は親の内訳であり、領域合計へ二重計上しない。

| 親 | 子 | 人日 | 子の依存 |
| --- | --- | ---: | --- |
| AWOP-10-18 | [AWOP-10-18-C1](./tickets/AWOP-10-18-C1-orphan-config-and-state-cleanup.md) | 2 | AWOP-10-12、AWOP-10-15-P4 |
| AWOP-10-18 | [AWOP-10-18-C2](./tickets/AWOP-10-18-C2-execution-order-audit.md) | 1 | なし（CANCELED） |
| AWOP-10-18 | [AWOP-10-18-C3](./tickets/AWOP-10-18-C3-hygiene-audit.md) | 2 | なし |
| AWOP-10-18 | [AWOP-10-18-C3-F1](./tickets/AWOP-10-18-C3-F1-local-runner-responsibility-split.md) | 2 | AWOP-10-18-C3 |
| AWOP-10-18 | [AWOP-10-18-C3-F2](./tickets/AWOP-10-18-C3-F2-invite-request-responsibility-split.md) | 2 | AWOP-10-18-C3 |
| AWOP-10-18 | [AWOP-10-18-C3-F3](./tickets/AWOP-10-18-C3-F3-analysis-contract-responsibility-split.md) | 2 | AWOP-10-18-C3 |
| AWOP-10-18 | [AWOP-10-18-C3-F4](./tickets/AWOP-10-18-C3-F4-large-test-suite-split.md) | 1 | AWOP-10-18-C3-F1〜F3 |

AWOP-10-19は、現行Testの個別Caseを要件・Contract・実行境界へ照合し、重複または明確に不要なCaseだけを削除する。子チケットの人日は親の内訳であり、領域合計へ二重計上しない。

| 親 | 子 | 人日 | 子の依存 |
| --- | --- | ---: | --- |
| AWOP-10-19 | [AWOP-10-19-C1](./tickets/AWOP-10-19-C1-core-unit-test-case-pruning.md) | 1 | AWOP-10-18 |
| AWOP-10-19 | [AWOP-10-19-C2](./tickets/AWOP-10-19-C2-runner-unit-test-case-pruning.md) | 1 | AWOP-10-18 |
| AWOP-10-19 | [AWOP-10-19-C3](./tickets/AWOP-10-19-C3-integration-test-case-pruning.md) | 1 | AWOP-10-18 |

AWOP-10-28は、前回の要件照合で製品システム要件外と判定した中央RepositoryのAgent／Skill評価Testと、Control Planeのimport alias専用Testを、Repository境界ごとに分けて削除する。製品要件・Security・Persistence・状態機械・DB／Migration・Protocol／Runner／WebのTestは対象外とする。

| 親 | 子 | 人日 | 子の依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-10-28 | [AWOP-10-28-C0](./tickets/AWOP-10-28-C0-repository-test-wiring-removal.md) | 1 | AWOP-13-12、AWOP-10-13、AWOP-10-15-P1、AWOP-10-19 | DONE |
| AWOP-10-28 | [AWOP-10-28-C1](./tickets/AWOP-10-28-C1-import-alias-test-removal.md) | 1 | AWOP-10-16、AWOP-10-19 | DONE |

AWOP-10-29は、現行4 Runtime RepositoryのTestを全件分類し、製品機能を保証する最小集合を残す。要件・公開Contract・Security・否定系・競合／冪等性・復旧／Cleanup・Persistence／Migrationの固有保証は維持し、完全な重複・Fixture／harness専用・実装詳細だけのCaseを根拠付きで削除する。Testは追加しない。

| 親 | 子 | Repository | 人日 | 子の依存 | 状態 |
| --- | --- | --- | ---: | --- | --- |
| AWOP-10-29 | [AWOP-10-29-C0](./tickets/AWOP-10-29-C0-control-plane-minimum-tests.md) | control-plane | 3 | AWOP-10-19、10-20、10-21、10-23、10-24、10-26、10-28-C1 | DONE |
| AWOP-10-29 | [AWOP-10-29-C1](./tickets/AWOP-10-29-C1-runner-minimum-tests.md) | runner | 2 | AWOP-10-19-C2、10-22、10-25、10-27 | DONE |
| AWOP-10-29 | [AWOP-10-29-C2](./tickets/AWOP-10-29-C2-protocol-minimum-tests.md) | protocol | 1 | AWOP-10-19-C2、10-22 | DONE |
| AWOP-10-29 | [AWOP-10-29-C3](./tickets/AWOP-10-29-C3-web-minimum-tests.md) | web | 1 | AWOP-10-19、10-22 | DONE |

AWOP-10-30は、AWOP-10-29完了後の利用者指示に基づき、Control Plane、Runner、Protocolの残存Testを再監査する。現行機能を保証する最低限のTestだけを残し、重複・harness専用・実装詳細Caseを追加削除する。Testは追加しない。WebはAWOP-10-29-C3で固有公開境界Testのみと確認済みのため変更しない。

| 親 | 子 | Repository | 人日 | 子の依存 | 状態 |
| --- | --- | --- | ---: | --- | --- |
| AWOP-10-30 | [AWOP-10-30-C0](./tickets/AWOP-10-30-C0-control-plane-minimum-tests-followup.md) | control-plane | 2 | AWOP-10-29-C0 | DONE |
| AWOP-10-30 | [AWOP-10-30-C1](./tickets/AWOP-10-30-C1-runner-minimum-tests-followup.md) | runner | 2 | AWOP-10-29-C1 | DONE |
| AWOP-10-30 | [AWOP-10-30-C2](./tickets/AWOP-10-30-C2-protocol-minimum-tests-followup.md) | protocol | 1 | AWOP-10-29-C2 | DONE |

AWOP-10-15は、次の子チケットへ分割して実行する。子チケットの人日は親の内訳であり、領域合計へ二重計上しない。

| 親 | 子 | 人日 | 子の依存 |
| --- | --- | ---: | --- |
| AWOP-10-15 | [AWOP-10-15-P1](./tickets/AWOP-10-15-P1-agent-runtime-typescript.md) | 2 | AWOP-10-14 |
| AWOP-10-15 | [AWOP-10-15-P2](./tickets/AWOP-10-15-P2-repository-maintenance-typescript.md) | 2 | AWOP-10-14 |
| AWOP-10-15 | [AWOP-10-15-P3](./tickets/AWOP-10-15-P3-remaining-tests-and-spikes-typescript.md) | 3 | AWOP-10-14 |
| AWOP-10-15 | [AWOP-10-15-P4](./tickets/AWOP-10-15-P4-repository-execution-integration.md) | 1 | P1〜P3 |

## B-07反映境界

B-07で初期VPS、Production Domain、VPS外Backup先の選択条件を承認済みとする。AWOP-10-01、AWOP-10-03、AWOP-10-08とその子チケットは、KAGOYAの2 GB初期構成、2 GB不合格時の4 GB再検証、Porkbunの購入直前Gate、Amazon S3 Standard東京（`ap-northeast-1`）のBlock Public Access・SSE-S3・TLS・最小権限IAM・料金確認を参照する。B-04のQuota・保持・添付暗号化方式と既存Application側AES-256-GCM Backup送信前暗号化を維持する。実際の契約、購入、Account・VPS・Domain・Backup Storage・DNS・TLS Resource作成、Credential発行、Data Upload、削除は本領域READMEやB-07承認だけでは実行せず、対象、送信Data、費用、副作用を示した後続Ticketの明示承認を必要とする。

## 推奨順

AWOP-10-10、AWOP-10-11の順でAWOP-10-01を完了し、AWOP-01-03の完了後にAWOP-10-02を開始する。Backup、Restore、Reconcileを閉じた後にRollback、監視、容量試験を行い、AWOP-10-09で技術手順を固定する。

## 領域外

- 本番事業者との契約と費用支払い
- Release Candidateの選定と展示手順
- 複数Active ControllerやKubernetes
- Object Storageへの移行

- [AWOP-10-10-R5](./tickets/AWOP-10-10-R5-pr-startup-safety-integration.md)：DONE。まとめPRの最新Safety Worker設定との局所統合確認。

AWOP-10-35の追加確認は[C16](./tickets/AWOP-10-35-C16-runner-finalizer-test-collection.md) Runnerの既存19件の収集、[C17](./tickets/AWOP-10-35-C17-cancel-db-test-registration.md) Cancel C2登録、[C18](./tickets/AWOP-10-35-C18-child-receipt-fixture-cleanup.md) Child Receipt fixture後片付け。C16は現行Unit 1,495件成功、既存skip 1件、未署名DMG検証で受け入れた。C17とC18も受け入れ済み。

- [AWOP-10-35-C19](./tickets/AWOP-10-35-C19-cancel-review-fixture-cleanup.md): 定期Cancel C1 fixtureのProject限定Automation Settings cleanup。既存4ケースのFK失敗を修正し、RootがC0／C1／C2の10件を検証する。

- [AWOP-10-35-C20](./tickets/AWOP-10-35-C20-browser-actor-fixture-cleanup.md): 最終Browserグループで再現したactor context fixtureのProject限定cleanup。既存の認可・Project分離・未認証拒否を維持し、Rootが16件を確認する。

- AWOP-10-35の子チケットの受け入れ根拠は[2026-11-18の判定記録](../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261118T080535Z-coordinator-acceptance.md)を参照。
