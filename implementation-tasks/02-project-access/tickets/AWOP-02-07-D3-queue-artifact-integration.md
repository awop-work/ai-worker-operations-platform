# AWOP-02-07-D3: Queue／Artifact Scope統合

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.5、`requirements/10-deployment-and-quality.md` 18.1
- 対応AC：20.1共通安全確認
- 親チケット：AWOP-02-07
- 依存：AWOP-02-07-D0〜D2、AWOP-06／09のRepository・API・Audit契約

## 目的

06／09が所有するQueue／Artifactの実RepositoryとAPI契約へD0〜D2のProject Scopeを接続し、Browser／Runnerを通した同一判定とDB Evidenceを確認する。

## Write Scope

- `tests/integration/awop-02-07-project-scope.test.ts`
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-07-D3/` のうち担当Workerが本Ticket用に新規作成するSummaryだけ
- Queue／Artifactの実RepositoryにおけるProject Context接続部分は、所有Ticketのファイル作成・受入後にCoordinatorが明示予約する
- `tsconfig.awop-02-07.json`と`package.json`の専用登録部分は、Coordinatorが共有登録Scopeを明示した場合だけ予約する

存在しないRepositoryやAPIを02-07が先行作成せず、Queue業務状態、Artifact本文、Audit Writerを所有しない。

## Coordinator開始ゲート（2026-09-07）

- Group：`AWOP-02-07-D3`、Integration target：`main`、専用Group Branch：`coordination/awop-02-07-d3`、所有者：Coordinator、Base commit：`52bcad3`。
- D0〜D2、AWOP-06-01、AWOP-09-08、AWOP-09-01、AWOP-09-10の受入済み契約と共有Test登録を確認した。Queue／Artifactの業務状態や本文、Audit Writerを先行作成しない。
- AWOP-09-06-C0およびAWOP-09-09-C0とはWrite Scopeを共有しない。D3はProject Context接続と専用Integration Testに限定し、Provider許可とSecret Scannerの実装を変更しない。

## 受け入れ条件

- [x] Queue／Artifactの読み書きが発行済みProject ContextとD0判定を必須とし、Project ID／Record ID／親ID単独で通らない
- [x] Task／Queue Entry、Artifact／Task、Artifact／ExecutionのProject不一致を拒否する
- [x] Browser／Runnerの同じ入力が同じ判定・外部非開示結果となる
- [x] ID列挙、失効Membership、Runner偽装、別Project権限混入でQueue、Artifact、Auditへ成功副作用を残さない

## 検証

- [x] 専用DBのProject A／B、親子Record、Queue Entry、Artifact MetadataによるIntegration Test
- [x] ID列挙、越境、失効、偽装、別Project混入、Rollback、Fixture Cleanup
- [x] 対象TestのLint／Typecheck、専用DB Integration、`git diff --check`（Repository全体Lint／Typecheck／Decision CheckはIntegration Gate／PR CIへ委譲）

## 実装停止条件

AWOP-06／09の実Repository、Transaction、API非開示Error、Audit Append契約と共有Test登録が受入済みになるまで開始しない。

## Coordinator受入記録（2026-09-08）

- Worker-1 attempt-01／02のReport、Summary、実差分を突合し、変更がD3のWrite Scope内（専用Integration TestとSummary）に限定されていることを確認した。
- 専用 `awop_test` をMigration 24適用済み状態で明示opt-in実行し、D3 Integration 2/2（Browser／Runner同一判定、Project越境拒否、Queue／Artifact副作用、Rollback、Fixture Cleanup）を非Skip・失敗0で確認した。
- 対象TestのLint／Typecheck、Skip-safe起動、差分検査の成功をWorker attempt-03 Reportと突合した。実DBゲートとcompleted Reportが揃い、受け入れ条件と必要な局所Evidenceが成立したため、`_accept AWOP-02-07-D3`を実行してTicketを`DONE`へ受け入れた。Repository全体回帰はIntegration Gate／PR CIへ委譲する。
