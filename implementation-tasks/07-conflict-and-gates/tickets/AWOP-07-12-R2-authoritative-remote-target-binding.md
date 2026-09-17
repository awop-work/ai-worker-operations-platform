# AWOP-07-12-R2: server-owned Remote target binding

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：4人日
- 種別：親追補子Ticket（PR #56レビューP1）
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節12.5、[13 決定事項](../../../requirements/13-decisions.md) B-05
- 対応AC：AC-18、AC-14、20.1共通安全確認
- 親チケット：[AWOP-07-12](./AWOP-07-12.md)
- 対象PR：[awop-control-plane#56](https://github.com/awop-work/awop-control-plane/pull/56)（受入完了までMerge保留）
- 依存：AWOP-07-11、AWOP-07-12-C0、AWOP-07-12-C1、AWOP-04-08、AWOP-04-09、AWOP-04-10、AWOP-09-02
- 所有Repository：`awop-control-plane`

## 目的

Cancel対象のPR／Task専用Remote Branch／統合済み基準Branch候補を、callerが渡したRemote targetではなく、Task、検証Snapshot、IP-04 Finalizer Result、Remote evidenceから一意に確定し、後続のdurable handoffとRemote操作が別Taskへ越境しないServer-owned bindingにする。

## Write Scope

- `prisma/models/remote-cancel-target-binding.prisma`（Task／Snapshot／Repository／Remote targetの不変bindingだけ）
- `prisma/migrations/00000000000038_awop_07_12_r2_remote_target_binding/migration.sql`
- `src/control-server/persistence/remote-cancel-target-binding-repository.ts`
- `src/control-server/workflow/finalizer/remote-cancel-target-binding.ts`
- `tests/unit/awop-07-12-r2-remote-target-binding.test.ts`
- `tests/integration/awop-07-12-r2-remote-target-binding.test.ts`
- `implementation-tasks/summaries/AWOP-07-12-R2/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

新しいモデルは既存のTask、Snapshot、Finalizer Result／evidenceの識別子を安全な値として保持し、既存モデルの関係定義や共通Schemaを広げる必要がある場合は、変更前にCoordinatorへ`partial`で返す。R1のCancel Review handoff、R3のClose／Delete順序、R4のterminal transaction、R5のRevert bindingは変更しない。

## 対象

- [ ] Project、Task、Execution、Repository、検証Snapshot、Remote evidenceの一致を検査してRemote target bindingを作成・再取得する
- [ ] 未統合の場合のPR targetとTask専用Branch target、統合済みの場合の基準Branch／integrated commit候補を、同一Task／Snapshot／Repositoryのserver-owned recordへ固定する
- [ ] callerがPR番号、Branch名、Repository、base Branch、commitを差し替えた入力を渡しても、既存bindingへ上書き・注入・越境できないようにする
- [ ] bindingの重複作成、stale Snapshot、Finalizer Result／Remote evidence欠落、別Task／別Project不一致を安全に拒否する
- [ ] R1以降が利用する固定IDと、既存Command Outbox／Operation Journalへ渡すToken-freeな参照境界を提供する

## 対象外

- Cancel ReviewのCANCEL決定からのhandoff／outbox発行（R1）
- Close確認前のDelete禁止とRemote operationの順序機械（R3）
- Task／Reservation／history／audit／dependent notificationのterminal transaction（R4）
- 統合済みRevert Requestのdurable bindingとpost-Revert Evidence判定（R5）
- Git／GitHub／Providerへの直接接続、実Remote操作、Runner／Transportの実装、UI、既存C0〜C2の純粋契約の削除

## 受け入れ条件

- [ ] Remote PR／Branch targetはserver-ownedな不変bindingからのみ解決され、caller inputだけで対象を指定できない
- [ ] Task、Snapshot、Repository、base Branch、integrated commit／PR identityが一致しない場合、作成・取得・後続操作の許可をfail-closedで拒否する
- [ ] 同一Operation／同一Task／同一Snapshotの再送は同じbindingへ収束し、別Taskまたは別Projectの同一識別子は受け入れない
- [ ] bindingにCredential、Token、Secret、Local Path、Raw Log、未検証Remote URLを保存またはResponseへ返さない
- [ ] 専用`awop_test` DBで正常系、caller target差替え、cross-task mismatch、stale／欠落Evidence、duplicate／retryをskipなしで検証する
- [ ] 変更後Headの対象TypeScript、Lint、architecture、`db:validate`、`git diff --check`と、対象Repositoryのrequired CI gateを確認できる

## 検証

- [ ] Unit Test：server-owned sourceの固定、caller input無視、Project／Task／Snapshot越境拒否
- [ ] 専用`awop_test` DB Integration：正常系、cross-task mismatch、stale／欠落Evidence、duplicate／retry、Read-only不変性
- [ ] 既存IP-04 Finalizer Result／Remote evidenceとAWOP-09-02 durable command boundaryの識別子照合
- [ ] 対象Typecheck、Lint、architecture、`npm run db:validate`、`git diff --check`、required CI gate

## 実装メモ

Remote操作をControl Serverから直接実行せず、R1のdurable handoffが参照するbindingを先に固定する。既存の検証Snapshot／Finalizer Result／Remote evidenceの意味を独自のPR番号やBranch名で再計算しない。承認済みSourceが不足する場合はdummy targetを作らず、R1以降を開始できない理由をReportへ残す。

## Coordinator開始ゲート（2026-09-17）

- AWOP-07-11、IP-04のAWOP-04-08〜04-10、AWOP-09-02の既存Result／Outbox境界、およびAWOP-07-12-C0／C1の純粋契約を確認した。C0〜C2の完了だけでは親AC-18の本番統合を満たさないが、R2が利用する入力契約は確認できる。
- R2は新しいControl Plane persistence／migrationと専用DB Integrationを所有し、R1〜R5の中で共有Schemaを先に変更するため、他の追補Ticketと並行Dispatchしない。Runner／Transportの実装は既存AWOP-05-05、AWOP-05-06、AWOP-05-09とAWOP-09-02を明示依存として再利用する。
- 対象PR #56はユーザー指定のP1 Evidence受入が完了するまでMerge保留とする。R2のWrite Scope、依存、検証Gateを確認済みのため、`READY`から`local-test-db`／`control-plane`でDispatchする。

## Coordinator再Dispatch記録（2026-09-17、attempt-01／attempt-02）

- attempt-01は`local-test-db`を指定してDispatchしたが、Worker Hostの環境プロファイルがCodex exec開始前に「source is unavailable or unsafe」と判定し、変更PathとTicket固有Validationなしの`blocked` Reportを返した。これは既存の専用loopback `awop_test`や`local-test-db`の利用実績が失われたことを示すものではなく、Dispatch後の固定Worker Hostへ安全な起動時接続情報が引き継がれなかった実行条件である。Coordinator側では過去Ticketと同様に専用DBを使用できるため、R2を`_block`へ変更しない。
- ReportをRuntime Rootから確認して`_collect AWOP-07-12-R2`を実行し、Ticketを`IN_PROGRESS`のまま保持した。attempt-02は、Workerの実装と局所Validationを進めるため`none`／`control-plane`で再Dispatchした。専用`awop_test` DB Integrationは実差分が揃った後にCoordinatorが同一Snapshotで実行し、skipなしのAcceptance Evidenceを補完する。

## Coordinator Dispatch記録（2026-09-17、attempt-02）

- 依存するAWOP-07-11、IP-04のAWOP-04-08〜04-10、AWOP-09-02、およびC0／C1を`DONE`として再確認し、R2を`IN_PROGRESS`へ遷移させた。Worker-1へ`none`／`control-plane`でattempt-02を再Dispatchした。Hostの`UNAVAILABLE`表示は停止理由にせず、Report到着後に差分・受入条件・局所Validation・専用DB Gateを確認する。
