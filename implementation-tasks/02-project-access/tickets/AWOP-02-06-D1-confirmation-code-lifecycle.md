# AWOP-02-06-D1: Confirmation Code Lifecycle

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.2、`requirements/13-decisions.md` A-21
- 対応AC：AC-20
- 親チケット：AWOP-02-06
- 依存：AWOP-02-06-D0、試行／再発行上限とAudit分類の承認

## 目的

D0の契約を使い、Codeの発行、再発行、最新世代、期限、試行制限、比較、消費を安全なDomain規則として実装する。

## Write Scope

- `src/control-server/confirmation-code/confirmation-code-lifecycle.ts`
- `src/control-server/persistence/confirmation-code-repository.ts`
- `tests/unit/confirmation-code-lifecycle.test.ts`
- `tests/unit/confirmation-code-repository.test.ts`
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-06/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

Invite状態、Membership、OAuth／Session、Mail Adapter、API、AuditEvent保存は変更しない。

## 受け入れ条件

- [x] 発行時のOpaque値と保存するDigestを分離し、再発行で旧世代を即時無効化する
- [x] `now < expiresAt`だけを有効とし、期限等値・期限後、旧世代、再利用、Identity不一致、試行上限超過を拒否する
- [x] 比較と消費を一回限りの条件付き更新へ渡し、同じ入力を二度成功させない
- [x] Error、Log、Audit IntentへCode、Email、Project内Data、Raw入力を含めない

## 検証

- [x] 注入Clockによる期限直前・等値・直後のUnit Test
- [x] 旧世代、再利用、試行／再発行上限、比較・消費、同時呼出しモデル、非開示の否定Test
- [x] `npm run lint`、`npm run typecheck`、`git diff --check`

## 実装停止条件

試行上限、再発行上限、失敗計上順、並行発行／消費方針、Audit分類が承認されるまで仮の数値や状態を固定しない。

## Coordinator Decision Gate

- Audit分類は`CONFIRMATION_CODE` Subjectとし、Eventを`ISSUED`、`REISSUED`、`REJECTED`、`CONSUMED`、`EXHAUSTED`に限定する。
- 1世代あたりの試行上限は5回、再発行は3回まで（初回を含め最大4世代）とする。旧世代は再発行時に即時無効化し、5回目の不正試行で`EXHAUSTED`へ遷移させる。
- 試行計上、比較、消費、Audit Appendは同一Transaction境界で扱い、Code、Email、Project内Data、Raw入力をAuditへ記録しない。

## Coordinator Review Follow-up

- 2026-08-31 UTC：PR #52レビューで、`reissue()`が旧世代の`REVOKED`を別Transactionで確定した後に新世代を発行しており、発行失敗時に有効なCodeが失われることを確認した。旧世代の失効と新世代の発行を同一Repository Transaction（または同一の呼出し側Transaction）へまとめ、発行失敗時は旧世代を`PENDING`へRollbackする。新世代発行失敗を意図的に発生させる否定Testを追加し、旧世代が残ることを検証する。D0のSchema／Migrationは変更しない。
- 2026-08-31 UTC：再レビューで、transaction capabilityを持たないRepositoryへの非原子的fallbackが残っている指摘を受領した。fallbackを`CONFIRMATION_CODE_LIFECYCLE_STORE_UNAVAILABLE`へfail-closed化し、`revoke`へ進まないこと、旧世代の`PENDING`／Versionが保持されることを否定Unit Testで確認した。
