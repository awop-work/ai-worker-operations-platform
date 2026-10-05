# AWOP-09-19-C19-R1-D1: プロジェクト構成のRepository選択

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 所有Repository：awop-web
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- 対応要件：親R1の要件と利用者の4項目
- 対応AC：親R1の選択・表示・同一対象の開始
- 依存：D0正式Ticketの固定読取契約でMock先行可能。実API結合とDB受入はD2で必須

## 目的

有効なRepositoryを選び、その対象とRunnerに一致した初期分析条件を表示して開始できるようにする。

## Write Scope

- `src/app/project-maps/project-maps-api.ts`
- `src/app/project-maps/project-maps-logic.ts`
- `src/app/project-maps/project-maps.tsx`
- `src/app/project-maps/project-maps.module.css`
- `tests/project-maps/`

## 対象

- [x] 初期分析パネルのRepository選択と条件取得を接続する。
- [x] 対象API契約とinteractionを検証する。

## 受け入れ条件

- [x] D0の認可付きGETで有効Repository候補を取得し、ラベル付きselectを初期分析パネルへ追加する。解除済みや未知の候補を補完・捏造しない。
- [x] Repository／Runner変更後に条件を再取得する。古い非同期応答で新しい選択を上書きしない。取得中・失敗時に古い条件で開始できない。
- [x] 選択候補が解除された場合は再取得して選び直せる。取得失敗、候補0件、未選択、開始不可を区別する。
- [x] 条件表示・開始Dialog・開始POSTのRepository／Runner IDを一致させる。Dialog表示後の選択変更・条件取得失敗で古い対象を開始しない。
- [x] DISABLED／RUNNING／DRAFT_REVIEW／UNINITIALIZEDの実際のAPI状態を日本語表示する。commit未確認、Runner未許可、AI未設定・未認証、未確認を具体的なコピーにする。
- [x] keyboard、focus、accessible labelを保つ。既存components、same-origin API Clientとskeletonを使い、依存追加をしない。

## 対象外

Map graph再設計、チャット・ヘルプ・プロフィール変更、DB・認可のBrowser実装、AI／GitHubへの直接接続、Commit／Push。

## 検証

- [x] 実際の利用者操作で候補選択、遅延応答の逆転、再取得失敗、対象解除、DialogとPOSTの一致を検証する。
- [x] D0のexact fixtureから外部入力parserを検証する。
- [x] 対象tests、typecheck、lint、diff checkを実行し、実API結合の未確認を明記する。

## 固定読取契約と開始Gate

CoordinatorがD0正式Ticketに固定したGET契約でMock先行する。`GET /api/projects/:projectId/baseline-analysis?repositoryId=<ID>&runnerId=<ID>`（両queryは任意）、responseは `{ repositories: [{ repositoryId, repositoryName, baseBranch }], selectedRepositoryId: string | null, selectedRunnerId: string | null, initialAnalysis: InitialAnalysisView | null }`。既存 `InitialAnalysisView` の項目と型を維持する。HTTP 403／404／409／503は既存API error扱い。D0 sourceはread-onlyで確認できるが変更・完成待ちのbusy pollはしない。

`ProjectMapsApi` に `getAnalysisOptions(projectId, selection)` を追加し、既存 `getPage(projectId)` とMap読取は保つ。optional methodやAPI未対応時のsilent fallbackを加えず、所有する全Mock利用側を更新する。初回options取得後と選択変更時のstale guardは同じsequenceで管理する。候補0件はinitialAnalysis nullで開始不可。選択されたrepository/runnerとresponseが一致しない場合はINVALID_RESPONSEとし、古い条件を使わない。

既存dirtyと現在のWeb Group Worktreeを確認済み。D0の実API完成前には結合成功と主張しない。typed fixture、Source、incremental patch、check結果を `tests/project-maps/` 内の必要なfixture／handoff、またはHost reportで引き渡す。今回の変更だけを保存し、Commit／Pushはしない。

## Coordinator attempt-01 collection and continuation

Partial report and actual API/parser/interaction delta inspected and collected. Eleven reported source/handoff files plus tracked snapshot and checksums retained at specification acceptance-artifacts/AWOP-09-19-C19-R1-D1/attempt-01. Typecheck, scoped lint/diff and 28 automated tests pass; real browser keyboard/focus and live API/DB are not verified. Keep IN_PROGRESS, not external BLOCKED. D0 attempt-01 was already collected and attempt-02 is active; don't race another D0 retry or change Control Plane source.

Correct within current scope:

- D0's formal correction requires initialAnalysis.runnerId: string | null in the exact response, equal to selectedRunnerId. Align fixture/parser/negative tests with that corrected shape. Don't silently synthesize a missing nested Runner identity from the root or retain a compatibility fallback for this unpublished contract. Reject missing/mismatched IDs and preserve selected Repository identity, latest-response guards and start POST consistency. Read current D0 formal contract; live integration remains D2-owned.
- tests/project-maps/browser-fixture.cjs is new handwritten source and violates the repository TypeScript rule. Replace it with a typed TypeScript loader/launcher included in appropriate test/typecheck compilation (existing tests/project-maps scope), keeping any CJS executable as tsc-generated ignored output only. Use existing installed tooling, no dependency fetch or browser permission bypass. Update handoff command to the actual reproducible typed build/generated runner; remove the superseded hand-written CJS source without touching unrelated files. Add a narrow tsconfig path to Scope only if compiler inclusion truly requires it and report which existing config before modifying outside scope.
- Preserve meaningful automated select/retry/late-response/removal/Dialog and keyboard/focus assertions. Do not claim mocked handler or static HTML generation as real browser validation. Prior Computer Use denial remains a limitation; real browser validation belongs the explicitly declared D2 integration gate, not permission to switch tools and bypass access denial. No actual API/user mutations or external calls.

Re-run invalidated scoped parser/interaction and typed fixture checks; preserve unchanged successes, don't mechanically repeat global build. Return exact incremental delta from this collected snapshot, actual source/checksums and updated D0 fixture/handoff. Remain partial until required keyboard/focus or integration gates are covered. Worker-3 IDLE after collection; Web scope independent of active D0 and R69 Control Plane work.

## Coordinatorの統合レビュー（attempt 1の修正対象）

- D0へ `initialAnalysis.runnerId: string | null` を含める修正を依頼済み。既存InitialAnalysisView契約と揃え、nested runnerIdを必須にしてselectedRunnerIdとの一致を確認する。未公開変更なので欠落を補完する互換処理を残さない。exact fixtureも更新する。
- 手書き `browser-fixture.cjs` はAGENTSのTypeScript Source規則に反する。今回追加したcjsを除去し、必要なら既存compilerの生成物のみを使う。実ブラウザ未確認はD2へ明記し、使えないBrowserのためだけに追加ビルド基盤を増やさない。既存interaction testによる利用者操作の検証Evidenceは維持する。
- 局所ACの実装・検証が完了したらcompletedで引き渡す。実API結合と実ブラウザ確認はD2の受入事項で、D1の局所完了と混同しない。必要な未確認事項はReportへ残す。

## Coordinator attempt-02 acceptance

Completed report and exact incremental delta reviewed and collected. Ten checksum-listed current source/handoff files plus manifest retained at acceptance-artifacts/AWOP-09-19-C19-R1-D1/attempt-02; two superseded browser fixture files confirmed absent. Parser requires nested runnerId and verifies matching selected Repository/Runner IDs without fallback. Missing, null/string mismatch and foreign IDs are rejected; matching explicit null remains valid for non-startable conditions. Existing sequence/cleanup and event-time invalidation prevent stale options/confirmation from driving POST; loading/error/no-candidate/unselected states remain distinct. Labels, focus trap/recovery and Escape cleanup remain in the existing component boundary, without new dependencies or build tooling.

Worker evidence: test compilation plus 29 focused tests, typecheck, scoped ESLint and diff check pass with zero failures/skips. Reviewed rendered-operation tests for inverted initial/retry/selection responses, failed refetch/removal recovery, disabled confirmation, POST identity and Tab/Shift+Tab trapping. Local AC/validation accepted under the formal integration review's explicit ownership division; these synthetic rendered operations are not real browser evidence. Real browser native keyboard/focus, live D0 API/dedicated DB, authority/concurrency and ordinary-source reflection remain D2-owned and unverified here. No installed/deployed behavior or real initial-analysis start claimed.
