# チケット開始順

この一覧は、122チケットを着手可能になる順へ並べたものだ。チケットの要件、対象、受け入れ条件は変更しない。

Waveは期間やSprintを表さない。担当者は、自分のチケットが参照する先行成果だけを確認する。前のWaveに未完了チケットがあっても、依存関係がなければ次のWaveを開始できる。同じWaveのチケットは、原則として並行開始できる。

## 着手判定

- チケット本文の明示依存と、この一覧の先行Gateを満たす
- 依存先が未完了の場合は、固定済み契約とMockで代替できる範囲だけを開始する
- 5人日を超える親チケットは、着手前に1〜5人日の子チケットへ分ける
- Schema、状態、認可、外部操作の契約子チケットを実装子チケットより先に閉じる
- 正式なIntegration TestとAcceptance Evidenceは、実装済みの依存先を使って取得する

この一覧とチケット本文に差がある場合は、要件定義とチケット本文を優先する。差を見つけた担当者は、実装前に依存またはWaveを更新する。

分割済みの親チケットは実行単位として子チケットを掲載する。親チケットは子チケットの完了と親の受け入れ条件確認をまとめるGateであり、親自身を別の実装として並行開始しない。

## 区分

| Wave | 主な作業 | 区切り |
| --- | --- | --- |
| W0〜W3 | 決定、開発環境、共通契約、技術スパイク | Phase 0の決定と共通基盤を固定 |
| W4〜W10 | 認証、Project、Request、Runner、Mapの基礎 | Task受領に必要な入力と通信を固定 |
| W11〜W16 | 受領、Workflow、Conflict、Human Gate | 協調実行と検証契約を固定 |
| W17〜W24 | Finalizer、Cancel、Map更新、画面結合 | Remote統合からDONEまでを接続 |
| W25〜W37 | ローカル受入、Staging、障害試験、容量試験、Release | Release CandidateのEvidenceを固定 |

## 開始Wave

リンク表示では`AWOP-`を省略している。人日は同じWaveに置いた親チケットの標準工数合計であり、期間を表さない。

分割済みの親チケットは、親の直下に`↳`で子チケットと依存順を掲載する。日付時点の進行状況は別セクションへ複製せず、子チケットの開始Waveと依存順はこの表で管理し、個別状態と要件は各チケット本文で管理する。

| Wave | 人日 | 決定と共通基盤 | 認証とRequest | Runnerと受領 | Workflow、Map、競合 | UIと運用 | 受入とRelease |
| ---: | ---: | --- | --- | --- | --- | --- | --- |
| W0 | 12 | ~~[01-01](./01-system-boundary/tickets/AWOP-01-01.md)~~<br>~~[13-01](./13-decisions/tickets/AWOP-13-01-decision-mapping.md)~~<br>~~[13-02](./13-decisions/tickets/AWOP-13-02-open-decisions.md)~~ | なし | なし | なし | なし | なし |
| W1 | 29 | ~~[01-02](./01-system-boundary/tickets/AWOP-01-02.md)~~<br>↳ ~~[01-07](./01-system-boundary/tickets/AWOP-01-07-shared-envelope-types.md)~~ → ~~[01-08](./01-system-boundary/tickets/AWOP-01-08-operation-identity-validation.md)~~<br>~~[01-03](./01-system-boundary/tickets/AWOP-01-03.md)~~<br>↳ ~~[01-09](./01-system-boundary/tickets/AWOP-01-09-postgres-prisma-baseline.md)~~ → ~~[01-10](./01-system-boundary/tickets/AWOP-01-10-migration-constraints-recovery.md)~~ → ~~[01-11](./01-system-boundary/tickets/AWOP-01-11-test-db-concurrency.md)~~<br>~~[13-03](./13-decisions/tickets/AWOP-13-03-deferred-items.md)~~<br>~~[13-04](./13-decisions/tickets/AWOP-13-04-runner-safety-spike.md)~~<br>~~[13-06](./13-decisions/tickets/AWOP-13-06-action-matrices.md)~~<br>~~[13-07](./13-decisions/tickets/AWOP-13-07-quality-decisions.md)~~ | なし | なし | なし | なし | なし |
| W2 | 31 | ~~[01-05](./01-system-boundary/tickets/AWOP-01-05.md)~~<br>~~[01-06](./01-system-boundary/tickets/AWOP-01-06.md)~~<br>↳ ~~[01-06-D0](./01-system-boundary/tickets/AWOP-01-06-D0-correlation-transport-contract.md)~~<br>↳ ~~[01-06-D1](./01-system-boundary/tickets/AWOP-01-06-D1-correlation-context-validator.md)~~<br>~~[13-05](./13-decisions/tickets/AWOP-13-05-concurrency-identity-spike.md)~~ | なし | ~~[05-01](./05-local-runner/tickets/AWOP-05-01.md)~~ | なし | なし | なし |
| W3 | 19 | ~~[01-04](./01-system-boundary/tickets/AWOP-01-04.md)~~<br>↳ ~~[01-14](./01-system-boundary/tickets/AWOP-01-14-project-scope-persistence.md)~~、~~[01-15](./01-system-boundary/tickets/AWOP-01-15-version-guard.md)~~、~~[01-16](./01-system-boundary/tickets/AWOP-01-16-restore-generation-fence.md)~~、~~[01-17](./01-system-boundary/tickets/AWOP-01-17-persistence-audit-context.md)~~<br>~~[13-08](./13-decisions/tickets/AWOP-13-08-traceability-reestimate.md)~~ | ~~[02-01](./02-project-access/tickets/AWOP-02-01.md)~~<br>↳ ~~[02-01-D0](./02-project-access/tickets/AWOP-02-01-D0-auth-session-boundary.md)~~、~~[02-01-D2](./02-project-access/tickets/AWOP-02-01-D2-application-session.md)~~、~~[02-01-D3](./02-project-access/tickets/AWOP-02-01-D3-browser-session-security.md)~~、~~[02-01-D1](./02-project-access/tickets/AWOP-02-01-D1-github-oauth-identity.md)~~ | なし | なし | なし | なし |
| W4 | 21 | なし | ~~[02-02](./02-project-access/tickets/AWOP-02-02.md)~~<br>↳ ~~[02-02-D0](./02-project-access/tickets/AWOP-02-02-D0-persistence-contract.md)~~ → ~~[02-02-D1](./02-project-access/tickets/AWOP-02-02-D1-membership-lifecycle-audit.md)~~ → ~~[02-02-D2](./02-project-access/tickets/AWOP-02-02-D2-project-transaction.md)~~ → ~~[02-02-D3](./02-project-access/tickets/AWOP-02-02-D3-project-list-read-model.md)~~<br>↳ ~~[02-02-D4 Test hardening](./02-project-access/tickets/AWOP-02-02-D4-test-execution-hardening.md)~~ → ~~[02-02-D5 Session boundary](./02-project-access/tickets/AWOP-02-02-D5-project-list-session-boundary.md)~~ | なし | ~~[08-01](./08-maps/tickets/AWOP-08-01.md)~~<br>↳ ~~[08-01-C0](./08-maps/tickets/AWOP-08-01-C0-map-schema-contract.md)~~ → ~~[08-01-C1](./08-maps/tickets/AWOP-08-01-C1-map-domain-constraints.md)~~ → ~~[08-01-C2](./08-maps/tickets/AWOP-08-01-C2-map-integrity-gate.md)~~ → ~~[08-01-C3 Test execution hardening](./08-maps/tickets/AWOP-08-01-C3-test-execution-hardening.md)~~ | なし | ~~[12-01](./12-acceptance-scenarios/tickets/AWOP-12-01-traceability.md)~~ |
| W5 | 22 | なし | [02-03](./02-project-access/tickets/AWOP-02-03.md)<br>↳ [02-03-D0](./02-project-access/tickets/AWOP-02-03-D0-role-permission-contract.md) → [02-03-D1](./02-project-access/tickets/AWOP-02-03-D1-project-authorization-read.md) → [02-03-D2](./02-project-access/tickets/AWOP-02-03-D2-role-permission-mutation-audit.md) → [02-03-D3](./02-project-access/tickets/AWOP-02-03-D3-api-db-integration.md) | [05-02](./05-local-runner/tickets/AWOP-05-02.md)<br>↳ [05-02-C0](./05-local-runner/tickets/AWOP-05-02-C0-pairing-exchange.md) → [05-02-C1](./05-local-runner/tickets/AWOP-05-02-C1-runner-cli.md) → [05-02-C2](./05-local-runner/tickets/AWOP-05-02-C2-registration-binding.md) | なし | なし | [12-03](./12-acceptance-scenarios/tickets/AWOP-12-03-test-registry.md) |
| W6 | 35 | なし | [02-04](./02-project-access/tickets/AWOP-02-04.md)<br>↳ [02-04-D0](./02-project-access/tickets/AWOP-02-04-D0-work-area-capability-contract.md) → [02-04-D1](./02-project-access/tickets/AWOP-02-04-D1-work-area-lifecycle-seed.md) → [02-04-D2](./02-project-access/tickets/AWOP-02-04-D2-capability-subset.md) → [02-04-D3](./02-project-access/tickets/AWOP-02-04-D3-db-integration.md)<br>[02-05](./02-project-access/tickets/AWOP-02-05.md)<br>↳ [02-05-D0](./02-project-access/tickets/AWOP-02-05-D0-invite-persistence-contract.md) → [02-05-D1](./02-project-access/tickets/AWOP-02-05-D1-invite-lifecycle.md) → [02-05-D2](./02-project-access/tickets/AWOP-02-05-D2-invite-acceptance-transaction.md) → [02-05-D3](./02-project-access/tickets/AWOP-02-05-D3-invite-api-db-integration.md)<br>[02-07](./02-project-access/tickets/AWOP-02-07.md)<br>↳ [02-07-D0](./02-project-access/tickets/AWOP-02-07-D0-project-scope-contract.md) → [02-07-D1](./02-project-access/tickets/AWOP-02-07-D1-browser-project-scope.md)／[02-07-D2](./02-project-access/tickets/AWOP-02-07-D2-runner-project-scope.md) → [02-07-D3](./02-project-access/tickets/AWOP-02-07-D3-queue-artifact-integration.md) | [05-03](./05-local-runner/tickets/AWOP-05-03.md)<br>↳ [05-03-D0](./05-local-runner/tickets/AWOP-05-03-D0-keychain-item-contract.md) → [05-03-D1](./05-local-runner/tickets/AWOP-05-03-D1-keychain-store.md) → [05-03-D2](./05-local-runner/tickets/AWOP-05-03-D2-credential-lifecycle.md) → [05-03-D3](./05-local-runner/tickets/AWOP-05-03-D3-real-macos-evidence.md) | なし | なし | なし |
| W7 | 79 | なし | [02-06](./02-project-access/tickets/AWOP-02-06.md)<br>↳ [02-06-D0](./02-project-access/tickets/AWOP-02-06-D0-confirmation-code-persistence-contract.md) → [02-06-D1](./02-project-access/tickets/AWOP-02-06-D1-confirmation-code-lifecycle.md) → [02-06-D2](./02-project-access/tickets/AWOP-02-06-D2-verification-db-integration.md)<br>[02-08](./02-project-access/tickets/AWOP-02-08.md)<br>[03-01](./03-request-contract/tickets/AWOP-03-01.md)<br>↳ [03-01-D0](./03-request-contract/tickets/AWOP-03-01-D0-request-state-persistence.md) → [03-01-D1](./03-request-contract/tickets/AWOP-03-01-D1-private-conversation-api-audit.md)<br>[03-02](./03-request-contract/tickets/AWOP-03-02.md)<br>[03-04](./03-request-contract/tickets/AWOP-03-04.md)<br>↳ [03-04-D0](./03-request-contract/tickets/AWOP-03-04-D0-task-contract-schema.md) → [03-04-D1](./03-request-contract/tickets/AWOP-03-04-D1-task-contract-scope-evidence-integration.md) | [05-04](./05-local-runner/tickets/AWOP-05-04.md)<br>↳ [05-04-C0](./05-local-runner/tickets/AWOP-05-04-C0-launchagent-lifecycle.md) → [05-04-C1](./05-local-runner/tickets/AWOP-05-04-C1-runner-availability-state.md)<br>[05-07](./05-local-runner/tickets/AWOP-05-07.md)<br>↳ [05-07-C0](./05-local-runner/tickets/AWOP-05-07-C0-repository-binding-identity.md) → [05-07-C1](./05-local-runner/tickets/AWOP-05-07-C1-task-worktree-lifecycle.md) → [05-07-C2](./05-local-runner/tickets/AWOP-05-07-C2-path-safety-integration.md) | なし | [09-01](./09-interface-and-artifacts/tickets/AWOP-09-01-internal-api-contracts.md)<br>↳ [09-01-C0](./09-interface-and-artifacts/tickets/AWOP-09-01-C0-api-schema-version-error-contract.md) → [09-01-C1](./09-interface-and-artifacts/tickets/AWOP-09-01-C1-auth-scope-contract-integration.md)<br>[09-08](./09-interface-and-artifacts/tickets/AWOP-09-08-artifact-storage.md)<br>↳ [09-08-C0](./09-interface-and-artifacts/tickets/AWOP-09-08-C0-artifact-storage-contract.md) → [09-08-C1](./09-interface-and-artifacts/tickets/AWOP-09-08-C1-manual-preview-share.md)<br>[09-10](./09-interface-and-artifacts/tickets/AWOP-09-10-audit-events.md)<br>↳ [09-10-C0](./09-interface-and-artifacts/tickets/AWOP-09-10-C0-audit-event-append-only-store.md) → [09-10-C1](./09-interface-and-artifacts/tickets/AWOP-09-10-C1-audit-ingress-search-auth.md) | なし |
| W8 | 69 | なし | [03-03](./03-request-contract/tickets/AWOP-03-03.md)<br>↳ [03-03-D0](./03-request-contract/tickets/AWOP-03-03-D0-clarifying-schema-state-guard.md) → [03-03-D1](./03-request-contract/tickets/AWOP-03-03-D1-contract-draft-lifecycle.md)<br>[03-05](./03-request-contract/tickets/AWOP-03-05.md)<br>↳ [03-05-D0](./03-request-contract/tickets/AWOP-03-05-D0-immutable-contract-version.md) → [03-05-D1](./03-request-contract/tickets/AWOP-03-05-D1-requester-approval-transaction.md) | [05-05](./05-local-runner/tickets/AWOP-05-05.md)<br>↳ [05-05-C0](./05-local-runner/tickets/AWOP-05-05-C0-transport-session.md) → [05-05-C1](./05-local-runner/tickets/AWOP-05-05-C1-heartbeat-lease.md) → [05-05-C2](./05-local-runner/tickets/AWOP-05-05-C2-execution-slots-queue.md)<br>[05-08](./05-local-runner/tickets/AWOP-05-08.md)<br>↳ [05-08-C0](./05-local-runner/tickets/AWOP-05-08-C0-process-group-stop.md) → [05-08-C1](./05-local-runner/tickets/AWOP-05-08-C1-path-env-credential-isolation.md) → [05-08-C2](./05-local-runner/tickets/AWOP-05-08-C2-egress-policy.md) → [05-08-C3](./05-local-runner/tickets/AWOP-05-08-C3-resource-limits-probe.md) | [08-02](./08-maps/tickets/AWOP-08-02.md)<br>↳ [08-02-C0](./08-maps/tickets/AWOP-08-02-C0-generic-analyzer-files.md) → [08-02-C1](./08-maps/tickets/AWOP-08-02-C1-git-diff-incremental.md) → [08-02-C2](./08-maps/tickets/AWOP-08-02-C2-fixture-determinism-errors.md) | [09-06](./09-interface-and-artifacts/tickets/AWOP-09-06-provider-permissions.md)<br>↳ [09-06-C0](./09-interface-and-artifacts/tickets/AWOP-09-06-C0-provider-permission-records.md) → [09-06-C1](./09-interface-and-artifacts/tickets/AWOP-09-06-C1-policy-version-revocation-audit.md)<br>[09-07](./09-interface-and-artifacts/tickets/AWOP-09-07-invite-mail-adapter.md) | なし |
| W9 | 63 | なし | [03-06](./03-request-contract/tickets/AWOP-03-06.md)<br>[03-07](./03-request-contract/tickets/AWOP-03-07.md) | [05-06](./05-local-runner/tickets/AWOP-05-06.md) | [04-01](./04-workflow/tickets/AWOP-04-01.md)<br>[07-01](./07-conflict-and-gates/tickets/AWOP-07-01.md)<br>[08-03](./08-maps/tickets/AWOP-08-03.md) | [09-09](./09-interface-and-artifacts/tickets/AWOP-09-09-secret-scanner.md) | なし |
| W10 | 81 | なし | [03-08](./03-request-contract/tickets/AWOP-03-08.md) | [05-09](./05-local-runner/tickets/AWOP-05-09.md) | [04-02](./04-workflow/tickets/AWOP-04-02.md)<br>[04-03](./04-workflow/tickets/AWOP-04-03.md)<br>[07-02](./07-conflict-and-gates/tickets/AWOP-07-02.md)<br>[08-04](./08-maps/tickets/AWOP-08-04.md) | [09-02](./09-interface-and-artifacts/tickets/AWOP-09-02-durable-runner-commands.md) | なし |
| W11 | 38 | なし | なし | [05-10](./05-local-runner/tickets/AWOP-05-10.md) | [04-04](./04-workflow/tickets/AWOP-04-04.md)<br>[07-03](./07-conflict-and-gates/tickets/AWOP-07-03.md)<br>[08-05](./08-maps/tickets/AWOP-08-05.md) | なし | なし |
| W12 | 23 | なし | なし | [06-01](./06-task-assignment/tickets/AWOP-06-01.md) | [07-04](./07-conflict-and-gates/tickets/AWOP-07-04.md) | なし | [12-02](./12-acceptance-scenarios/tickets/AWOP-12-02-e2e-fixtures.md)<br>[01-06-PROP](./01-system-boundary/tickets/AWOP-01-06-PROP-correlation-propagation-integration.md) |
| W13 | 20 | なし | なし | [06-02](./06-task-assignment/tickets/AWOP-06-02.md) | [07-06](./07-conflict-and-gates/tickets/AWOP-07-06.md) | なし | なし |
| W14 | 53 | なし | なし | [06-03](./06-task-assignment/tickets/AWOP-06-03.md)<br>[06-04](./06-task-assignment/tickets/AWOP-06-04.md)<br>[06-05](./06-task-assignment/tickets/AWOP-06-05.md)<br>[06-07](./06-task-assignment/tickets/AWOP-06-07.md) | [04-05](./04-workflow/tickets/AWOP-04-05.md)<br>[07-07](./07-conflict-and-gates/tickets/AWOP-07-07.md)<br>[07-10](./07-conflict-and-gates/tickets/AWOP-07-10.md) | なし | なし |
| W15 | 60 | なし | なし | [06-06](./06-task-assignment/tickets/AWOP-06-06.md) | [04-06](./04-workflow/tickets/AWOP-04-06.md)<br>[07-05](./07-conflict-and-gates/tickets/AWOP-07-05.md)<br>[07-09](./07-conflict-and-gates/tickets/AWOP-07-09.md) | [09-03](./09-interface-and-artifacts/tickets/AWOP-09-03-project-dashboard.md)<br>[09-04](./09-interface-and-artifacts/tickets/AWOP-09-04-action-screens.md) | なし |
| W16 | 29 | なし | なし | [06-08](./06-task-assignment/tickets/AWOP-06-08.md) | [04-07](./04-workflow/tickets/AWOP-04-07.md)<br>[07-08](./07-conflict-and-gates/tickets/AWOP-07-08.md)<br>[08-06](./08-maps/tickets/AWOP-08-06.md) | なし | なし |
| W17 | 18 | なし | なし | なし | [04-08](./04-workflow/tickets/AWOP-04-08.md) | なし | なし |
| W18 | 24 | なし | なし | なし | [04-09](./04-workflow/tickets/AWOP-04-09.md)<br>[07-11](./07-conflict-and-gates/tickets/AWOP-07-11.md) | なし | なし |
| W19 | 14 | なし | なし | なし | [04-10](./04-workflow/tickets/AWOP-04-10.md) | なし | なし |
| W20 | 24 | なし | なし | なし | [07-12](./07-conflict-and-gates/tickets/AWOP-07-12.md)<br>[08-07](./08-maps/tickets/AWOP-08-07.md) | なし | なし |
| W21 | 12 | なし | なし | なし | [08-08](./08-maps/tickets/AWOP-08-08.md) | なし | [12-05](./12-acceptance-scenarios/tickets/AWOP-12-05-runner-faults.md) |
| W22 | 10 | なし | なし | なし | [08-09](./08-maps/tickets/AWOP-08-09.md) | なし | なし |
| W23 | 20 | なし | なし | なし | [04-11](./04-workflow/tickets/AWOP-04-11.md) | なし | なし |
| W24 | 26 | なし | なし | なし | [04-12](./04-workflow/tickets/AWOP-04-12.md) | [09-05](./09-interface-and-artifacts/tickets/AWOP-09-05-evidence-screens.md) | なし |
| W25 | 17 | なし | なし | なし | なし | [09-11](./09-interface-and-artifacts/tickets/AWOP-09-11-ui-quality.md) | [12-04](./12-acceptance-scenarios/tickets/AWOP-12-04-concurrency-faults.md)<br>[12-06](./12-acceptance-scenarios/tickets/AWOP-12-06-git-reconciliation.md) |
| W26 | 4 | なし | なし | なし | なし | [10-10](./10-deployment-and-quality/tickets/AWOP-10-10-staging-https-entry.md) | なし |
| W27 | 4 | なし | なし | なし | なし | [10-11](./10-deployment-and-quality/tickets/AWOP-10-11-staging-services.md) | なし |
| W28 | 8 | なし | なし | なし | なし | [10-02](./10-deployment-and-quality/tickets/AWOP-10-02-deploy-migrations.md) | なし |
| W29 | 17 | なし | なし | なし | なし | [10-03](./10-deployment-and-quality/tickets/AWOP-10-03-consistent-backups.md)<br>[10-07](./10-deployment-and-quality/tickets/AWOP-10-07-observability.md) | なし |
| W30 | 18 | なし | なし | なし | なし | [10-04](./10-deployment-and-quality/tickets/AWOP-10-04-restore-generation.md)<br>[10-06](./10-deployment-and-quality/tickets/AWOP-10-06-rollback.md) | なし |
| W31 | 8 | なし | なし | なし | なし | [10-05](./10-deployment-and-quality/tickets/AWOP-10-05-runner-reconciliation.md) | なし |
| W32 | 8 | なし | なし | なし | なし | [10-08](./10-deployment-and-quality/tickets/AWOP-10-08-capacity-test.md) | なし |
| W33 | 8 | なし | なし | なし | なし | なし | [11-02](./11-release-plan/tickets/AWOP-11-02-demo-reset.md)<br>[11-04](./11-release-plan/tickets/AWOP-11-04-new-user-rehearsal.md) |
| W34 | 8 | なし | なし | なし | なし | [10-09](./10-deployment-and-quality/tickets/AWOP-10-09-security-recovery.md) | なし |
| W35 | 12 | なし | なし | なし | なし | なし | [11-01](./11-release-plan/tickets/AWOP-11-01-release-candidate.md)<br>[11-03](./11-release-plan/tickets/AWOP-11-03-release-runbooks.md)<br>[12-07](./12-acceptance-scenarios/tickets/AWOP-12-07-security-recovery.md) |
| W36 | 1 | なし | なし | なし | なし | なし | [12-08](./12-acceptance-scenarios/tickets/AWOP-12-08-evidence-report.md) |
| W37 | 8 | なし | なし | なし | なし | なし | [11-05](./11-release-plan/tickets/AWOP-11-05-demo-evidence.md)<br>[11-06](./11-release-plan/tickets/AWOP-11-06-rerelease.md) |

## Staging開始Gate

W1の共通基盤完了だけでは外部Stagingを開始しない。W25までのローカル実装・受入Taskを完了し、次の確認をCoordinatorが取得してからW26へ進む。

- Web、Workflow Controller、PostgreSQL、Artifactのローカル接続を確認する
- Local DBのMigration、Test DB reset、代表的なIntegration Testを確認する
- Local Runner、Local Git、主要な画面操作を含む代表経路を確認する
- `npm run check`と対象範囲の追加検証が成功していることを確認する

このGateは外部VPS、Domain、Mail、Backupへ接続する許可ではない。W26の`AWOP-10-10`開始前にB-07承認と、対象・設定・送信データの個別承認を別途確認する。

## 親チケット完了Gate

開始Waveに子チケットを掲載した分割済み親は、掲載した子チケットをすべて完了し、親の受け入れ条件を確認した後に完了とする。親チケットを依存先に指定する後続チケットは、この確認が完了するまで開始しない。

AWOP-10-01はW26とW27へ子チケットを分けているため、Staging開始Gateに加えて次を満たしてから親を完了とする。

| 親 | 追加Gate | 親の完了条件 |
| --- | --- | --- |
| AWOP-10-01 | ローカル動作確認Gate → B-07承認 → AWOP-10-10 → AWOP-10-11 | 10-10、10-11の完了、外部Resource承認、Staging全体の受け入れ確認 |

## 決定Gate

AWOP-13-02は決定の管理を開始するチケットであり、B-01〜B-08を自動的に確定しない。次のチケットへ進む前に、該当値の承認記録を確認する。

| 決定 | 適用前に確認するチケット |
| --- | --- |
| B-01 Service名とDomain | AWOP-09-04、AWOP-10-01、公開画面の文言確定 |
| B-02 Capability初期値 | AWOP-02-04、AWOP-06-01 |
| B-03 Cancel後処理 | AWOP-12-05の正式なE2E |
| B-04 Artifact保持と暗号化 | AWOP-09-08、AWOP-10-03 |
| B-05 Git自動化初期値 | AWOP-04-10、AWOP-09-04 |
| B-06 Runner配布と署名 | AWOP-05-03-D0、AWOP-05-03-D3、AWOP-05-10 |
| B-07 VPS、Domain、Backup先 | AWOP-10-01、AWOP-10-03 |
| B-08 Heartbeatなどの時間値 | AWOP-05-10、AWOP-12-05の合否判定 |

外部のVPS、Domain、Mail、Git Service、Backup、Code Signingへ接続または送信する作業は、この開始順だけでは承認済みにならない。対象、送信データ、変更内容について別途承認を得る。

## 契約Gate

次の親チケットは相互の契約を参照する。親チケット同士を待たせず、契約子チケットを先に作る。

- AWOP-13-04の実現可能性確認をAWOP-05-01へ引き継ぐ。同じmacOS実験とEvidenceを二重に作らない
- W16でAWOP-04-08とAWOP-08-06のVerified Impact参照Schemaを固定し、AWOP-08-06、AWOP-04-08の順に結合する
- AWOP-04-11のIntegration Evidence入力契約をW20より前に固定し、AWOP-08-07とAWOP-08-09を完了してからAWOP-04-11を閉じる
- AWOP-04-11とAWOP-09-05のIntegration Confirmation契約を先に固定し、画面結合はW24で行う

## 再実行

AWOP-12-08が不合格の場合は、原因となった機能チケットへ戻る。修正後に新しいRelease Candidateを作り、AWOP-12-04〜AWOP-12-08とAWOP-11-05を再実行する。過去のEvidenceを新しいRelease Candidateへ流用しない。