# AWOP-09-21-C4-D0: Web開始RequestのChat操作をC2経路へ接続する

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/03-request-contract.md` §6.1、`requirements/09-interface-and-artifacts.md`
- 対応AC：AWOP-09-21-C4のWeb Chat操作
- 親：AWOP-09-21-C4
- 依存：AWOP-09-21-C1、AWOP-09-21-C2
- 所有Repository：`awop-web`

## 目的

Webで始めたRequestの質問・回答、Contract承認、初期Task確認、承認済み計画の見直しを、既存のRequest画面からC2のAPI経路へ接続する。C3／C14の実Runner往復が完成するまで、画面とAPI境界を先に固定する。

## Write Scope

- `src/app/request-center/`
- `src/app/request-contract-approval.tsx`
- `src/app/request-contract-approval-api.ts`
- `src/app/request-contract-approval-logic.ts`
- `src/app/request-contract-approval.module.css`
- `src/app/projects/[projectId]/requests/`
- `tests/request-center/`
- `tests/request-contract-approval/`
- `tests/request-contract-approval.test.ts`
- `tests/request-contract-approval-scope.test.ts`

## 対象

- [x] Web開始のRequestを同じ画面内で質問・回答からContract承認まで進め、初期Task確認の画面境界を構成する
- [x] 承認済みContractの範囲内で、計画Role保有者がTask Planの相談・見直しを始められる表示と入力をFixture境界で構成する
- [x] Runner待機、認可拒否、再送・重複、再承認待ちを区別して示し、別画面への移動を必須にしない

## 対象外

- C3／C14の実Runner往復、追加Roleの管理画面、外部AIサービスへの送信、C4親の最終E2E

## 受け入れ条件

- [x] C2の公開済みRequest作成・会話・承認APIを利用し、Web開始操作を同じChat文脈で継続できる。計画の読取・見直しはFixture境界までとし、本番Route接続は親C4で受け入れる
- [x] 無権限、Viewer、Runnerオフライン、古いVersion、重複応答に対し安全な状態と再試行方法を表示する
- [x] 初期Taskと再承認待ちを区別し、非公開Requestを他利用者へ表示しない

## 検証

- [x] 画面Interaction、API契約のStub／Fixture、認可拒否・待機・再送のTest
- [x] Typecheck、Lint、対象Build、`git diff --check`

## Coordinator Review（readiness）

C1の固定Role認可とC2のRequest／初期計画APIはDONE。C3はC14のControl Plane本番配送待ちだが、Webの入力・表示とC2 API境界は固定済みの契約とStubで先行できる。C4親の実Runner往復ACは残し、このTicketでは実Runner成功とみなさない。Web Group Branchの既存未コミット差分はDashboardとManual Integration Testで、上記Write Scopeと重ならない。GitHub接続と実AIサービス送信は行わない。

## Coordinator Review（attempt 1）

ReportとWebの8 Pathを回収した。Request会話、承認、初期Task表示、計画相談の画面・API境界と対象Test 17件、Typecheck、Lint、Build、差分Checkの成功が報告された。ただしControl Planeの現行`conversation`／`approval` Routeはstale・duplicate・conflictを同一HTTP 409へ変換するため、Webが409を一律「重複」と表示する実装は古い版を誤案内する。識別できない409は汎用競合として最新状態の再取得を促すよう修正を依頼した。Control PlaneにはTask Planの読取／見直しHTTP Routeがまだなく、現在の計画操作はfixture境界だけである。この不足は親C4の本番往復Gateとして記録し、C4-D0の既定画面で利用可能と誤認させないよう確認する。Ticketは`IN_PROGRESS`のままattempt 2へ再Dispatchした。

## Coordinator Review（attempt 2）

HTTP 409を汎用競合に留め、未提供のTask Plan Routeを既定APIから呼ばない差分と対象Test 24件、Typecheck、Lint、Build、差分Checkの成功を確認した。残る画面文言に内部実装名が表示され、既定画面ではまだ確認できない初期Taskを承認案内が約束している。利用可能な操作と表示文言を一致させ、日本語の利用者向け表現に直すよう依頼し、`IN_PROGRESS`のままattempt 3へ再Dispatchした。Task Planの本番Routeと実往復は親C4のGateに残す。

## Coordinator Review（attempt 3）

Reportの3 Pathと既存C4-D0差分を照合した。既定Request詳細から内部実装名を除き、公開済みC2 APIに計画読取Routeがない間は初期Taskを表示できないと案内する。Fixtureで計画を取得した場合のTask表示・再承認表示、無権限・待機・競合時の状態を対象Testで確認した。Worker報告のTypecheck、対象ESLint、Test 24/24、Build、差分Checkは成功し、Coordinatorの差分Checkも成功した。C4-D0の9 PathだけをGroup BranchのCommit `556a3a4`へ分離して受け入れた。子Ticketの範囲は公開済みC2 Routeと計画Fixture境界までとし、計画の本番Route、実Runner往復、追加Role画面、最終E2Eは親C4に残す。
