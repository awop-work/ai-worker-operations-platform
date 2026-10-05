# AWOP-09-19-C19-R1-D0: 初期分析の対象・commit・AI条件のAPI接続

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 所有Repository：awop-control-plane
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- 対応要件：親R1の要件と利用者の4項目
- 対応AC：親R1のAPI・永続化・否定系
- 依存：既存C5／C19／C10／C12-D2契約。R68共有契約には依存しない

## 目的

解除済みを除外したRepository選択と、基準commit・本人RunnerのCLI状態に基づく開始条件をproduction読取・登録・開始経路へ接続する。

## Write Scope

- `dist/project-analysis-setup-delivery/`

Final handoff-only retry: all implementation/test sources and test compiler configuration are read-only. Preserve the current final source from the user conversation. No database execution, compilation/unit rerun, source correction or ordinary checkout reflection. Earlier implementation scopes are closed for this retry.

## 対象

- [x] GitHub verifierを `{ baseBranch, currentCommitSha }` の検証済みsnapshotを返す形に変更し、登録へ両方を渡す。共通production wrapperとMock利用側の型を更新する。既存再認可・scopeチェックを維持する。
- [x] 解除済みを新規初期分析の候補から除外する。既存Map／Draftの履歴参照では行を失わない。
- [x] `GET /api/projects/:projectId/baseline-analysis` に最小の読取経路を追加し、`repositoryId`／`runnerId` の任意選択を受ける。返却は `repositories: [{ repositoryId, repositoryName, baseBranch }]`、`selectedRepositoryId`、`selectedRunnerId`、`initialAnalysis`（既存summaryの表示項目・canStart・disabledReason）。未選択は有効Repositoryを表示名・ID順で選ぶ。明示した解除済み／異ProjectのIDへ無断fallbackせず拒否する。契約・schemaとexact fixtureをD1へ引き渡す。
- [x] 既存projectionを再利用し、Repository／Runner選択が条件に反映されるようにする。無関係なdashboard読取とMap履歴は壊さない。
- [x] Project／Owner provider permissionを開始可否の必須条件にしない。現在の本人Runner session／restore generationに結び付くCLI availability reportの唯一のAVAILABLE entryを表示・条件に使う。古い／欠落／未知／複数候補は未確認として扱い、認証済みCLIがないのにcanStartをtrueにしない。production Runnerは設定されたproviderだけを報告している既存契約を使う。独自のaccount IDや許可の自動付与を作らない。
- [x] 開始POSTでも選択Repository、RunnerへのRepository許可、現在のCLI状態、既存baseline／draft gateと権限を検証する。DB更新と開始の既存排他・auditを維持する。

## 対象外

実GitHub照会、実AI起動、開発DB変更・Reset、Schema migration、他人のCLI情報の公開、Provider権限の新設、旧Repositoryのcommit一括補填、Commit／Push。

## 受け入れ条件・検証

- [x] GitHub branch responseの正しいSHAだけが登録へ渡る。欠落・不正SHA・取得失敗で登録しない。既存URL／非公開／branch否定系が通る。
- [x] 有効候補だけを返し、明示したRepository／Runnerに一致した条件を返す。解除済み／異Project／失効membership／旧session／genを拒否する。
- [x] ProjectのProvider許可行が0件でも、本人Runnerの現在の認証済みCLI報告がある場合に正しく判定する。未知・欠落・古い報告を拒否する。
- [x] commit nullは専用理由 `REPOSITORY_COMMIT_UNCONFIRMED`、非ACTIVEは候補外、AIは `AI_CLI_UNAVAILABLE` として表示用に区別する。
- [x] focused unitとtypecheck・lint・diff checkを実行する。新DB suiteは専用Test DBでのみ実行できるguard・exact commandを引き渡す。Mock成功をDB成功と扱わない。

## 開始条件と引渡し

既存Group Worktreeで他のRequest／Protocol ticketと非重複Scopeを確認済み。既存dirtyを保存してincremental deltaだけを作る。外部fetchはsynthetic mockのみ。正式Ticketとrequirementsを根拠に実装し、新たな設計承認の儀式を追加しない。ローカル変更・検証は利用者の今回の依頼で許可されている。

局所検証後にfixture、exact response schema、production wiring、incremental patch、Source checksumと実行Commandを `dist/project-analysis-setup-delivery/` へ保持する。DB実行はCoordinatorがguardと専用環境を確認して行う。

## Coordinatorの統合レビュー（attempt 1の修正対象）

- exact GET契約の `initialAnalysis` に `runnerId: string | null` を含め、`selectedRunnerId` と一致させる。D1 parserはこの項目を必須にしている。fixture／schema／共有DTOも同じ形にする。
- `requirements/08-maps.md` §13.7の許可済み読み取り専用委任を維持する。Requester AdminとRunner Ownerの同一性を追加の必須条件にして既存委任を拒否しない。Project scope・RepositoryRunnerBinding・現在のOwner membership／Runner sessionを検証し、他人の認証情報や生CLI報告は公開しない。
- productionの既存readinessは接続確認のみで、CLAIMED bindingからのRESUMABLEを遮断していなかった。新規発行のbaseline／draft gateと、同じ既存bindingへの安全な再送／再開を区別する。旧session・許可失効時は再開でも拒否する。production compositionを通す回帰検証を追加する。
- verifier snapshotの型変更による既存production runtimeテストのコンパイル失敗を修正し、新unit／DB suiteを正規test tsconfigへ含める。この必要最小限の追加Scopeを上記で許可した。
- DB suiteは登録時commit永続化と開始時再検証を受入できるケースを提供する。実GitHub／AIを呼ばず、専用DB fixtureとsynthetic transportを使う。既存の排他・audit経路を迂回しない。

このレビュー指摘と局所Evidenceを解消するまでD0を受け入れない。

## Coordinator attempt-02 DB validation and retry

Report already collected; all 20 source checksum inputs match retained acceptance-artifacts/AWOP-09-19-C19-R1-D0/attempt-02 and the isolated HEAD+D0 validation copy. Dedicated loopback awop_test execution: 10 tests, 9 passed, 1 failed, zero skipped/cancelled. Existing repository ownership tests passed. New setup suite fails on its first production settings POST: expected 201, actual 403. Later CLI, delegation, duplicate and RESUMABLE assertions are NOT verified. Status remains IN_PROGRESS.

Investigate real production authorization against synthetic fixture/session timestamps, CSRF, membership and registration scope. Identify fixture versus product cause and fix minimally, never bypass authorization or weaken assertions. Preserve current session/generation rejection, authorized delegation, registration audit and existing concurrency safeguards. Return actual compiled full DB entry and scoped checks. Coordinator alone injects the reviewed dedicated DB environment; no secret reads or actual GitHub/AI.

Test compiler configuration editing ownership transfers to R69 for its retry; retain all existing D0 test registrations. D0 must not edit tsconfig.control-plane-tests.json in this attempt. Dedicated DB helper typecheck passed; raw logs and credentials remain private.

## User handoff: attempt-03 scope and D2 ownership

The user conversation is executing D2 and owns ordinary-source reflection and all remaining DB execution. Do not run the DB suites again from this Coordinator or D0 Worker, including the previously prepared DB helper. The earlier follow-up to repeat DB validation here is superseded.

The user identified the missing ProjectRolePermission catalog fixture behind the 403 and updated the test. The append-only audit cleanup issue is addressed using the existing dedicated-test-DB temporary schema, migrate deploy, and owned-schema drop pattern. Preserve the current test; do not overwrite these concurrent corrections or restore an older fixture.

D0 attempt 3 is limited to non-DB local validation and updated handoff/checksums. Production source reflection and D2 acceptance remain owned by the user conversation. When this clarification arrived, attempt-03 report already existed: it reports preserving the concurrent isolated-schema change, successful compilation and 72 unit tests, and no DB connection. Collect and retain that evidence; do not redispatch DB work. Any new mismatch is reported to the D2 owner before editing.

Attempt-03 is collected as REVIEW/partial and worker-2 is IDLE. The user conversation subsequently corrected the DB fixture reportDigest to include the migration-required `sha256:` prefix. No additional retry or Dispatch is needed. Dedicated-schema DB validation, updated checksums, ordinary-source reflection and D2 acceptance remain with that conversation. Preserve the existing nine-passing-test repository ownership DB evidence in `acceptance-artifacts/AWOP-09-19-C19-R1-D0/attempt-02/db-validation.json` and its retained source snapshot. This historical ownership result does not claim the newly corrected setup lifecycle has passed; the attempt-03 retained snapshot predates the latest reportDigest correction and must not overwrite it.

## Final handoff-only retry after D2 DB success

User conversation D2 reports the dedicated-schema lifecycle passed 1/1, failed 0, skipped 0 with the final fixture: canonical role permissions, Runner Owner permission, sha256-prefixed digest, existing closed old session and noncurrent generation. Verified registration audit, current CLI revalidation, delegation, duplicate start, RESUMABLE and revocation rejection. Prior repository ownership DB gate remains 9 passed. See specification acceptance-artifacts/AWOP-09-19-C19-R1-D0/d2-db-success-handoff.json and attempt-02/db-validation.json. Treat these as D2/Coordinator-provided evidence, never as a new Worker DB execution.

This is a short finalization attempt only. Read the current source; refresh source checksums and handoff README/validation to identify the final fixture and reference the D2-owned successful evidence. Keep historical attempt artifacts immutable. Retain actual final fixture bytes in the delivery directory if needed for the checksum handoff. Do not modify any implementation or test source. Do not rebuild or rerun already successful tests or DB suites. Return completed if handoff is consistent, explicitly delegating whole-repository/post-reflection checks and D2/parent acceptance to the user conversation. If concurrent source changes invalidate the captured evidence, report the mismatch without editing or launching tests. No source changes, commit/push or ordinary reflection.
