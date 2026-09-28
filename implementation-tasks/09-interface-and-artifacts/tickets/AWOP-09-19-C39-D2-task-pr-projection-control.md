# AWOP-09-19-C39-D2: 作成済みPRのTask読取契約

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.2、利用者の2026-09-27画面指摘
- 親：AWOP-09-19-C39
- 依存：AWOP-09-19-C32-D0、AWOP-09-19-C39-D0、AWOP-09-19-C39-D4、AWOP-09-19-C39-D5、AWOP-09-19-C39-D6
- 所有Repository：`awop-control-plane`

## 目的

Task詳細から、そのTaskのFinalizerが作成したDraft PRを実在する記録に基づいて開けるよう、Project内Task読取応答へ確認済みPR参照を加える。

## Write Scope

- `src/control-server/persistence/project-dashboard-read-model.ts`のTask読取投影
- `src/app/api/projects/dashboard-read/`のTask応答契約・Serialize
- `src/app/api/projects/[projectId]/tasks/[taskId]/`のTask読取経路
- `tests/unit/`のTask読取・PR投影に関するTest
- `tests/integration/`のTask読取・Project境界に関するTest

## 対象

- [x] FinalizerがTaskに対して確定したPR番号・URLを、既存の永続記録からProject境界を守って読み取る
- [x] URLと番号の整合が確認できた場合だけTask応答に提示し、未作成・未確認・不整合ではリンク可能な値を出さない
- [x] 既存のTask応答とFinalizer操作、認可・Versionの意味を変えない

## 受け入れ条件

- [x] Draft PR成功Taskの読取応答は対応するPR参照を返し、別Project・別TaskのPRを混ぜない
- [x] 未作成・失敗・URL不一致はPR参照なしで安全に表示できる
- [x] 対象の読取・境界Test、必要なDB Gate、Typecheck／Lint／Build、`git diff --check`が成功する

## 対象外

- GitHub APIへの新規接続、PRの作成・Merge、Web表示

## 実装メモ

C39親の再照合で、FinalizerのDraft PR成功がTask詳細に結び付いていないことを確認した。最初に既存の永続記録とTask読取経路を調べ、PR URLが保存されていない場合は推測でURLを合成せず、必要な契約差分をCoordinatorへ報告する。Runtime DBの変更が必要なら専用`awop_test` Gateを使う。

## Coordinator Review（attempt-01）

`local-test-db` ProfileのSourceが未利用または安全条件を満たさず、Worker本体が起動する前に停止した。変更Pathはなく、実装や受入条件の外部Blockerではない。`none`で実装を再割当し、DB Gateは差分ができてから専用`awop_test`で確認する。

## Coordinator Review（attempt-02）

提出差分のPR参照は`command_outbox`の`commandKind = DRAFT_PR`から読んでいるが、既存DBの`command_outbox_command_kind_check`は`DRAFT_PR`を許可しない。Finalizerの永続記録は`runner_finalizer_commands`に`operation = DRAFT_PR`、`result_payload`として保存される。専用`awop_test`実行でもFixtureの`command_outbox`挿入が制約違反になった。実際のFinalizer記録をProject・Task・復元世代・結果の境界で読み取るよう修正し、その記録を使う統合Testに直す。DBは最初の実行時点でMigrationが4件古く、`analysis_bindings.runner_delegation_state`も欠けていたが、専用`awop_test`へ既存Migration 49〜52を適用済み。修正後のDB Gateを再実行する。TicketはIN_PROGRESSのままとする。

## Coordinator Review（attempt-03）

参照元を実際の`runner_finalizer_commands`へ修正し、Project・Task・復元世代・CommandとResultの同一性を照合した。Protocolの`RunnerFinalizerCompletion`はPR番号だけを持ち、Runnerの`gh pr list`取得とFinalizer結果もURLを保存しない。そのため現行の成功結果でもPRリンクは常に`null`となり、正の受入条件を満たさない。URLをRepository識別子から推測しない方針は維持する。D4でProtocol結果契約、D5でRunnerのGitHub実結果と配送を追加した後、本Ticketで確認済みURLを投影し、専用`awop_test`で成功・失敗・不一致を再検証する。TicketはIN_PROGRESS。

D4はFinalizer ProtocolのWire Versionをv2へ上げるため、Control Planeの固定v1 Command発行と旧キュー読取をD6で更新する。D2のPR投影はD6の配送契約を受け入れてから最終検証する。

## Coordinator引継ぎ（D4〜D6受入後）

D4／D5／D6はDONE。Control Planeの`runner_finalizer_commands.result_payload`にはProtocol v2の確認済み`pullRequestUrl`と`pullRequestNumber`が保存される。公開Protocol Commit `292ec01`をControl Planeへ通常`npm ci`で導入し、Prisma Clientを生成した。専用`awop_test`のFinalizer DB統合Gateも成功済み。D2は既存のProject／Task／復元世代／Command・Result照合を維持し、成功したDraft PR結果だけをURLと番号の整合確認後にTask応答へ投影する。URLは合成しない。DB ProfileなしでWorkerへ再割当し、専用DB GateはCoordinatorが差分Snapshotで実行する。

## Coordinator Review（attempt-04）

Reportの4 PathとPR参照の実差分を回収した。Protocol v2の成功Resultから番号・URLを照合してTask応答へ投影し、未配送・失敗・不一致を非表示にするUnit／Serialize確認、Typecheck、Build、対象Lint、差分検査はWorker報告上成功。Coordinatorが専用`awop_test`でDB統合Test 2件を実行したところ、1件目はFixture cleanup時に`project_automation_settings`の外部キーが残ってProject削除に失敗し、2件目はテスト先Schemaに`analysis_bindings.repository_runner_binding_id`列がなく失敗した。DB Gateは未成立でありIN_PROGRESSを維持する。Workerは対象Integration TestのFixture cleanupと現行Migrationを備えた隔離Schemaでの実行を整え、Project／Task境界と成功・失敗・不一致を再検証する。D2以外の共有Worktree差分は維持する。

## Coordinator Review（attempt-05）

Workerは対象Integration TestのFixture cleanupに`project_automation_settings`削除を追加し、専用`awop_test`内の一意な隔離Schemaへ現行Migrationを適用する準備・後片付けを追加した。対象Unit、Typecheck、Test Build、Lint、DB Schema検査、差分検査は成功。Coordinatorが同じ差分Snapshotで専用DB統合Testを再実行し、Project一覧／Dashboard／Task詳細のPR URL正表示と不一致・失敗・未配送の非表示、Taskless Binding表示の計2件が成功した。前回の外部キーとBinding列の失敗は解消した。Worker ReportはDB Gate未実行時点の`partial`なので、Tooling上の最終受入には確認済みEvidenceを反映したcompleted Reportが必要。IN_PROGRESSを維持する。

## Coordinator Review（attempt-06）

Reportの4 Pathと現行差分を照合し、追加変更がないことを確認した。Project／Task／復元世代／Command・Resultと番号・URLの整合を確認したProtocol v2 Draft PR成功結果だけをTask応答へ投影する。未作成・失敗・不一致では参照を出さない。attempt-05と同じ差分SnapshotでCoordinatorが実行した専用`awop_test` DB統合Test 2件、対象Unit 7件、Typecheck、Build、対象Lint、差分検査が成功している。共有Worktreeの同一FileにはC10の概要投影とC34の未割当Gate処理など別Ticketの既存差分が共存するため、D2の受入はPR参照部分を対象に判断し、後続のCommitでは他Ticketの変更を紛失させない。
