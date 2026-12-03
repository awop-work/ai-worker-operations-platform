# AWOP-10-18: Repository構成と保守性の整理

- 状態：DONE
- 優先度：P1
- 見積もり：5人日
- 対応要件：なし（開発運用・Repository衛生）
- 対応AC：なし（正式Ticketの品質整理）
- 依存：AWOP-10-12、AWOP-10-15-P4

## 目的

現行の実行経路に不要な設定・旧Coordination artifactを除き、実行順、Test、Sourceの保守性を根拠付きで整理する。製品の挙動、公開Contract、Security境界は変更しない。

## 対象

- 現行のPackage／CI／Scriptから参照されない一回限りのTypeScript設定と、旧Coordination状態ファイルを整理する
- `EXECUTION_ORDER.md`の肥大した表構造を、Ticketの順序・依存・Gateを失わない形で監査し、必要な構造整理を行う
- 500行・1000行超のSource／Testと、現行Emit設定に入らないTestを要件・実行経路・責務で分類する

## 対象外

- 製品Sourceの挙動、API／Schema／Migration、認証・認可、Runtime安全境界の変更
- 要件対応を確認しないTestの一括削除、Git履歴の書換え、`implementation-tasks/runtime`の削除
- 将来用途だけの抽象化、新規依存Package、外部Service接続、Secret／Credentialの収集

## 受け入れ条件

- [x] C1とC3の対象Ticketが受入済みで、C2は利用者判断で対象外とし、各判定にRepository相対PathとValidation Evidenceがある
- [x] 現行経路に不要な設定・旧状態artifactが、Product Testの実行経路を欠落させずに整理されている
- [x] `EXECUTION_ORDER.md`の順序、依存、Gate、進捗の正本性を維持した構造整理または不要性の根拠がある
- [x] 大きなFileと未実行Testについて、削除・分割・現状維持の判断が要件と責務に対応付けられている
- [x] 製品挙動、公開Contract、Security境界、Migration、外部接続に変更がない

## 検証

- [x] 子Ticket固有の設定・参照・構造監査
- [x] 子Ticketの対象Pathに対応するTypecheck／Test／Lintまたは読み取り専用監査
- [x] 統合SnapshotのRepository-wide回帰と`git diff --check`

## 実装メモ

AWOP-10-12のサイズ検査は検出だけを担当するため、既存Fileをサイズだけで削除・分割しない。現行の共通TypeScript target、正式Ticket、要件、Test実行経路を照合し、判断できないものは別Follow-upへ残す。

## 子チケット

| 子 | 内容 | 人日 | 状態 |
| --- | --- | ---: | --- |
| [AWOP-10-18-C1](./AWOP-10-18-C1-orphan-config-and-state-cleanup.md) | 孤児設定と旧Coordination状態の整理 | 2 | DONE |
| [AWOP-10-18-C2](./AWOP-10-18-C2-execution-order-audit.md) | `EXECUTION_ORDER.md`構造監査 | 1 | CANCELED |
| [AWOP-10-18-C2-R1](./AWOP-10-18-C2-R1-execution-order-structure.md) | `EXECUTION_ORDER.md`分割構造の実施 | 1 | CANCELED |
| [AWOP-10-18-C3](./AWOP-10-18-C3-hygiene-audit.md) | 未実行Testと肥大Moduleの分類監査 | 2 | DONE |
| [AWOP-10-18-C3-F1](./AWOP-10-18-C3-F1-local-runner-responsibility-split.md) | Local Runner責務分割 | 2 | DONE |
| [AWOP-10-18-C3-F2](./AWOP-10-18-C3-F2-invite-request-responsibility-split.md) | Invite／Request責務分割 | 2 | DONE |
| [AWOP-10-18-C3-F2-R1](./AWOP-10-18-C3-F2-R1-next-route-import-resolution.md) | Next.js Route分割後の相対Module解決 | 0.5 | DONE |
| [AWOP-10-18-C3-F3](./AWOP-10-18-C3-F3-analysis-contract-responsibility-split.md) | Analyzer／Contract責務分割 | 2 | DONE |
| [AWOP-10-18-C3-F4](./AWOP-10-18-C3-F4-large-test-suite-split.md) | 大規模Test Suite分割 | 1 | DONE |
| [AWOP-10-18-C3-F4-R1](./AWOP-10-18-C3-F4-R1-test-entrypoint-cleanup.md) | import-only Test entrypointの整理 | 1 | DONE |
| [AWOP-10-18-C3-R1](./AWOP-10-18-C3-R1-large-file-reassessment.md) | 残存肥大Fileの再監査 | 1.5 | DONE |
| [AWOP-10-18-C3-R2](./AWOP-10-18-C3-R2-draft-input-parser-split.md) | Draft入力Parserの責務分割 | 1.5 | DONE |
| [AWOP-10-18-C3-R3](./AWOP-10-18-C3-R3-macos-d3-host-runner-split.md) | macOS D3 Host Runnerの責務分割 | 1.5 | DONE |
| [AWOP-10-18-C3-R4](./AWOP-10-18-C3-R4-strict-facade-review.md) | 残存大型Facadeの厳格再審査 | 1.5 | DONE |
| [AWOP-10-18-C3-R5](./AWOP-10-18-C3-R5-transport-boundary-cleanup.md) | Transport Contract／Store境界整理 | 1.5 | DONE |
| [AWOP-10-18-C3-R6](./AWOP-10-18-C3-R6-invite-mail-boundary-cleanup.md) | Invite Mail境界整理 | 1.5 | DONE |

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 所有者：Coordinator
- Base commit：`681faf7c5af780869a04f9ae303e297e685037b8`
- Child Task：C1、C2、C3監査、C3-F1〜F4。各Follow-upは同一Group Branch上で非重複Scopeを実行する

## Coordinator受入Evidence

- C1：`implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-18-C1-orphan-config-and-state-cleanup.md` と `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C1/20260904T022156Z-worker-1.md`。不要設定・root artifactを整理し、共通targetへの引継ぎと `npm test` 成功を確認済み。
- C2：監査Summary `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C2/20260904T014321Z-worker-2.md` は履歴として保持するが、利用者判断によりC2 TicketはCANCELED。`implementation-tasks/EXECUTION_ORDER.md`は変更しない。
- C3：`implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-18-C3-hygiene-audit.md` と `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3/20260904T014052Z-worker-3.md`。未実行Test 48件と大規模Source／Testを全件分類し、削除候補を根拠なく作らないことを確認済み。
- C3-F1：`implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-18-C3-F1-local-runner-responsibility-split.md`、Summary、Commit `3319e8b`。Local Runnerの責務分割と局所Typecheck／compiled Testを確認し、`DONE`として受入済み。
- C3-F2：`implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-18-C3-F2-invite-request-responsibility-split.md`、`implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-F2/20260904T041514Z-worker-1.md`、Report `implementation-tasks/runtime/worker-host/worker-1/AWOP-10-18-C3-F2/attempt-01/coordination-report.json`。Route／Invite／Persistenceの責務分割、Web／remaining typecheck、compiled Test 45 pass・39 skip・0 failを確認し、`DONE`として受入済み。
- C3-F3：`implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-18-C3-F3-analysis-contract-responsibility-split.md`、`implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-F3/20260904T043828Z-worker-1.md`、Commit `096567c`。Analyzer／Draft／Task Contractの責務分割、remaining／spikes typecheck、compiled Test 17 pass・6 skip・0 failを確認し、`DONE`として受入済み。
- C3-F4：`implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-18-C3-F4-large-test-suite-split.md`、`implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-F4/20260904T045919Z-worker-1.md`、Commit `8754b4a`。6つの大規模Testのroot entrypoint／fixture／scenario分割、case登録一致、compiled Test、対象ESLint、`git diff --check`を確認し、`DONE`として受入済み。Dedicated DBのSkipは既存opt-in条件による。
- C3-F2-R1：`implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-18-C3-F2-R1-next-route-import-resolution.md`、`implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-F2-R1/20260904T051514Z-worker-1.md`、Commit `222dfb1`。9つのRoute関連Moduleを確認し、8つの実変更でNext.js/Turbopackの相対Module解決を修正。Web build／typecheck、対象compiled Test 9 pass・22 skip・0 fail、対象ESLint、`git diff --check`を確認し、`DONE`として受入済み。
- C3-F4-R1：`implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-18-C3-F4-R1-test-entrypoint-cleanup.md`、`implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-F4-R1/20260904T054833Z-worker-1.md`、Commit `07d210c`。6つのimport-only root Testを削除し、21 scenarioを直接`.test.ts`として検出する3 target設定へ整理。Base Snapshotとの内容一致、6 suiteのcase数、fresh discovery、対象compile／Test、`git diff --check`を確認し、`DONE`として受入済み。
- 統合Gate：`npm run check`のfile-size、Lint、Typecheck、全769 Test（636 pass・133既存Skip・0 fail）は成功したが、`build:web`がF2で追加したRoute内部Moduleの`.js`相対ImportをTurbopackで解決できず失敗した。原因切り分けのため`AWOP-10-18-C3-F2-R1`を追加し、親Ticketは`IN_PROGRESS`を維持する。
- 最終統合Gate：F2-R1適用後の最終Snapshotで`npm run check`（file-size warnings 2、既存Lint warning 1、全769 Test 636 pass・133既存Skip・0 fail、`build:web`成功）と`git diff --check`が成功した。`build:web`の既存Edge Runtime `node:crypto` warningは変更対象外である。
- 利用者追加Scope：F4のroot Test entrypointがimport-onlyであるため、`AWOP-10-18-C3-F4-R1`を追加した。親Ticketは追加Scopeの完了まで`IN_PROGRESS`とする。
- F4-R1後の最終統合Gate：削除・rename・3 target設定適用後の`npm run check`（file-size warnings 2、既存Lint warning 1、全972 Test 817 pass・155既存Skip・0 fail、`build:web`成功）と`git diff --check`が成功した。既存のEdge Runtime `node:crypto` warningおよびDedicated DBのSkipは変更対象外・既存条件による。
- C2の監査結果に基づく構造整理は、利用者の明示判断により採用せず、C2および`AWOP-10-18-C2-R1`をCANCELEDとした。元の`implementation-tasks/EXECUTION_ORDER.md`は変更しない。
- C3の分割候補は、Source挙動・公開Contract・Security境界を変えない最小ScopeでF1〜F3を先行Dispatchし、F4はSource分割後に再評価する。
- 利用者追加Scope：F1〜F4-R1後も肥大Fileが残るため、`AWOP-10-18-C3-R1`で追跡Text File全体の再計測と責務監査を先行する。実装は監査後の別Follow-upへ分離し、完了まで親Ticketを`IN_PROGRESS`とする。
- C3-R1：再監査Summary `implementation-tasks/summaries/tickets/10-deployment-and-quality/AWOP-10-18-C3-R1/20260904T060744Z-worker-1.md` とReportを確認し、500行以上94件・1,000行以上6件の全件判定、既存WARN 2件、実行経路監査、`git diff --check`成功を確認して受入済み。明確な追加実装候補をC3-R2／C3-R3へ分離した。
- 利用者追加Scope：C3-R1の判定に基づき、Draft入力Parser分割を`AWOP-10-18-C3-R2`、macOS D3 Host Runner分割を`AWOP-10-18-C3-R3`として作成した。両Ticketの依存・Write Scope・局所Validationを確認し、完了まで親Ticketを`IN_PROGRESS`とする。
- C3-R2：Report `implementation-tasks/runtime/worker-host/worker-1/AWOP-10-18-C3-R2/attempt-01/coordination-report.json`、Summary、実差分を確認し、payload／message parserの責務分離、既存Facade／alias／入力検証の維持、局所Typecheck・Build・Test・Lint・`git diff --check`成功を確認して受入済み。Commit `203b95a`。
- C3-R3：Report `implementation-tasks/runtime/worker-host/worker-2/AWOP-10-18-C3-R3/attempt-01/coordination-report.json`、Summary、実差分を確認し、Bundle検証／Broker・cleanupの責務分離、既存D3 Facade／安全境界／Callerの維持、局所Typecheck・Build・28 compiled Test・Lint・`git diff --check`成功を確認して受入済み。Commit `203b95a`。
- 最終統合Gate：R2/R3適用後のCommit `203b95a`で`NODENV_VERSION=24.14.0 nodenv exec npm run check`が成功した。file-sizeは既存WARN 2件（`implementation-tasks/EXECUTION_ORDER.md`、`package-lock.json`）、Lintは既存WARN 1件、全982 Testは823 pass・159既存skip・0 fail、全target typecheck成功、`build:web`成功（既存Edge Runtime `node:crypto` warning）を確認した。R2/R3のSource／Summary／Ticket以外のProduct変更はない。
- 利用者追加Scope：R2/R3後も1,000行超Facadeが残るため、`AWOP-10-18-C3-R4`で800行以上の残存Source／Testと1,000行超Facadeの維持判定を厳格に再審査する。実装は監査後の別Follow-upへ分離し、完了まで親Ticketを`IN_PROGRESS`とする。
- C3-R4：Report `implementation-tasks/runtime/worker-host/worker-1/AWOP-10-18-C3-R4/attempt-01/coordination-report.json`、Summary、実差分を確認した。変更はWrite Scope内のSummary 1件のみで、800行以上22件・1,000行以上5件の全件列挙、3 Facadeの不変条件に基づくMaintain／Follow-up判定、Test境界・入口・再Export・設定監査、局所Validation成功を確認し、`DONE`として受入済み。Transportのruntime import cycleとInvite Mail責務混在は、別Follow-upへ分離した。
- 利用者追加Scope：C3-R4の監査結果に基づき、TransportのContract／Store依存方向整理を`AWOP-10-18-C3-R5`、Invite Mail delivery境界整理を`AWOP-10-18-C3-R6`として起票する。両TicketはR4受入済みSnapshotと既存のAWOP-05-05／AWOP-09-07契約に依存し、互いにWrite Scopeを重複させない。完了まで親Ticketを`IN_PROGRESS`とする。
- C3-R5：Report `implementation-tasks/runtime/worker-host/worker-1/AWOP-10-18-C3-R5/attempt-01/coordination-report.json`、Summary、実差分を確認し、Transport Contract／Errorとrotation storeの専用Module化、公開Facade／既存Caller／Session不変条件の維持、runtime import cycle除去、局所Typecheck・Build・Unit 24件・Integration 2件・Lint・import smoke・`git diff --check`成功を確認して受入済み。Commit `a9f85b8`。R6のInvite Mail差分は別Ticketとして保持した。
- C3-R6：Report `implementation-tasks/runtime/worker-host/worker-2/AWOP-10-18-C3-R6/attempt-01/coordination-report.json`、Summary、実差分を確認し、Invite Mail boundaryの専用Module化、公開Facade／Invite transaction／recipient binding／post-commit・Secret非記録境界の維持、局所Typecheck・Build・Unit 15件・Mail Integration 4件・Lint・import smoke・`git diff --check`成功を確認して受入済み。Commit `ec8f87f`。AWOP-09-07 Testの標準compiled discovery登録は別Scopeとし、R6のBlockerにはしない。
- 最終統合Gate（R5/R6適用後）：Commit `c6849a3`を最終Source Snapshotとして`NODENV_VERSION=24.14.0 nodenv exec npm run check`を実行し、file-size warnings 2件（`implementation-tasks/EXECUTION_ORDER.md`、`package-lock.json`）・failures 0・read errors 0、既存Lint warning 1件、全1,291 Testは1,058 pass・233既存skip・0 fail、全target typecheck成功、全compiled build成功、`build:web`成功を確認した。既存Edge Runtimeの`node:crypto` warningは変更対象外。R5/R6適用後の親AC／Group Gateを満たした。
