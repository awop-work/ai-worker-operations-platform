# AWOP-04-03-R4: PR #18 Proposal耐久予約と再起動回帰

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（PRレビュー修正。親Ticketの標準工数へ二重計上しない）
- 種別：PRレビュー修正Follow-up（durable reservation／restart recovery）
- 対応要件：`requirements/04-workflow.md` §7.8、`requirements/10-deployment-and-quality.md` §18.2、§18.3、`requirements/13-decisions.md` A-20
- 対応AC：AWOP-04-03 AC-19、AWOP-04-03-D2「重複提案を重複Taskへ変換しない」
- 親チケット：AWOP-04-03
- 先行Follow-up：AWOP-04-03-R2、AWOP-04-03-R3（いずれもDONE）
- 対象PR：[Control Plane #18](https://github.com/awop-work/awop-control-plane/pull/18)
- 対象Head Branch：`codex/awop-04-03-parent-pr`
- 所有Repository：`awop-control-plane`
- 依存：AWOP-04-02、AWOP-04-03-D2、AWOP-04-03-R2、AWOP-04-03-R3

## 目的

Control Server再起動後も同一Worker Task Proposalを一度だけ受理し、ProposalからTaskへの引渡しを二重適用しない永続・原子的な予約境界をPR #18へ接続する。

## 修正判断

PR #18の現Head `b59b4ed897d3262a6d64dda9926da94f8b241bef` への再レビューで、同一Proposalの重複予約が`InMemoryWorkerTaskProposalReservation`と`WorkerTaskProposalIntegration`のprocess-local `Set`に依存していると指摘された。Control Server再起動後は予約が消えるため、同じProposalを再受理して2件目のTaskへ渡せる。これは要件10 §18.2の再送防止、§18.3の再起動復旧、D2の重複Proposal ACに対する必須修正である。

R2/R3は受入済みの完了Scopeであり、既存Ticketを再オープンして黙って拡張しない。Production compositionへ永続Storeを接続し、予約とRun ControllerへのTask hand-offを同じ原子的な永続境界で確定する修正と、Controllerインスタンス再生成後のDB回帰をこのFollow-upで扱う。

## Write Scope

- `src/control-server/request/supervisor/worker-task-proposal/`
- `src/control-server/persistence/worker-task-proposal-reservation.ts`
- `prisma/models/worker-task-proposal.prisma`
- `prisma/schema.prisma`
- `prisma/migrations/00000000000034_awop_04_03_durable_proposal_reservation/`
- `tests/unit/awop-04-03-r4-durable-proposal-reservation.test.ts`
- `tests/integration/awop-04-03-r4-durable-proposal-reservation.test.ts`
- `.github/workflows/ci.yml`

実装時はこのRepository相対Pathの範囲だけを変更する。既存のAWOP-04-02 Gate本体、Supervisorの別Proposal Schema、Runner／Protocol、UI、親Ticket、既存Summary、mainの直接変更は行わない。追加Pathが必要な場合は自分でScopeを拡張せず、Reportの`followup_requests`へ理由を返す。

## 対象

- [ ] Proposal IDとfingerprintの予約をDB等の永続Storeへ移し、サービス再起動後も同一Proposalを重複拒否できるproduction compositionにする
- [ ] 予約、Proposal→Task hand-off、commit／releaseの失敗境界を同一の原子的な永続境界で扱い、再起動途中の未確定状態を安全側へ倒す
- [ ] process-localの既定fallbackがproduction経路の耐久性を隠さないよう、productionで永続予約が未接続の場合は受理せず明示的にfail-closedにする（テスト用InMemory実装は残してよい）
- [ ] 同じDBを共有する別Controller／Integrationインスタンスの順次・並行再送を検証し、受理は一度だけで2件目のTaskを作らないことを確認する
- [ ] DB障害、同一Proposal IDの異なるfingerprint、予約後の引渡し失敗を理由Code付きで拒否し、既存の直接Worker起動拒否を維持する
- [ ] 新しいrestart回帰がPR CIで必ず収集・実行されるGateへ接続する

## 対象外

- Worker Task Proposal以外のReplay／Operation Journalの一般化
- AWOP-04-02のWorker Launch Gate、Task／Execution Schemaの既存機能変更
- Supervisor prompt、Conflict Engine、Human Gate、Runner／Protocol、API、UI
- PR #18のMerge、Force Push、既存PR以外のBranch変更

## 受け入れ条件

- [ ] Production compositionがrepository-backedな予約を必須とし、Control Serverを再起動して同じDBへ同一Proposalを再送しても、最初の1件だけが受理される
- [ ] Proposal IDまたはfingerprintのDB一意制約とatomic reserve／commitにより、並行再送でも受理が1件、重複拒否が残り、2件目のTaskが作成されない
- [ ] 予約とTask hand-offの途中でProcessが終了・DB操作が失敗しても、再送を黙って二重適用せず、未確定状態を再調整可能な拒否または既存受理へ収束させる
- [ ] 永続予約の読込・書込失敗、同一ID異Payload、古い予約状態は安定した拒否理由Codeで返し、永続状態を壊さない
- [ ] 変更後Headでrestart／順次／並行ReplayのUnit／専用DB Integration、TypeScript検査、対象Lint、`git diff --check`が成功し、PR CIの必須Gateでskipがない

## 検証

- [ ] Unit Test（repository-backed portの一意予約、commit／release、fail-closed default）
- [ ] 専用DB Integration Test（migration、Controller再生成、順次／並行Replay、Task件数、DB障害／失敗境界）
- [ ] 既存AWOP-04-03 D0／D1／D2 Integration Gateと新R4 TestのCI収集・pass／skip確認
- [ ] 変更対象Typecheck、ESLint
- [ ] `git diff --check`

## 実装メモ

既存のPrisma／Repository transaction境界とAWOP-04-02のRun Controller契約を再利用する。Proposal予約だけを別のprocess-local Setへ複製せず、永続一意性とTask hand-offの関係を追跡できる最小のStoreを追加する。未確定の予約を無条件に削除して再利用可能にする方式は採用せず、再起動後の再送が安全側へ収束することを優先する。
