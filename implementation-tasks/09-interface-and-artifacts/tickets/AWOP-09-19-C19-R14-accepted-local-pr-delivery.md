# AWOP-09-19-C19-R14: 受入済みローカル残差分のPR化と差分整理

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：R3/R4/R6/R7/R8/R10/R11/R12と2026-10-07利用者の追加PR・差分整理依頼
- 対応AC：受入済み実装のPR引渡し、ローカル動作維持と未Commit重複の除外
- 依存：AWOP-09-19-C19-R3、R4、R6、R7、R8、R10、R11、R12（DONE）
- Group Branch：coordination/initial-analysis-progress-20261006
- PR Delivery Branch：delivery/accepted-local-changes-20261007

## 目的

受入済み通常checkoutの残差分を仕様/Protocol/Control Plane/Runner/WebのPRへ引き渡し、そのCommitをローカル基準へ反映して未Commit重複を解消する。作業中の仕様チャット拡張は保持する。

## Snapshotと子Ticket

入力はacceptance-artifacts/AWOP-09-19-C19-R14/inputに保持しchecksumを記録した通常checkoutのSource/Test/Migration。ProtocolのみR6-Pの受入済みinitial-analysis-transport.tsとinitial-analysis-progress.test.tsもSession Sourceから追加した。Node/Runners/App/DB/環境ファイルは入力に含めない。

PR-P/C/R/WでSnapshotを検証し、ConsumerのProtocol公開固定SHAを揃える。各OwnerのSession内dist/r14-pr-integrationはCoordinatorが作成したlinked worktree。BaseはProtocol/Runner origin/main、Control Plane/Web origin/develop。仕様PRはacceptance-artifacts/AWOP-09-19-C19-R14/specのorigin/main。現在のSource、稼働環境、作業中のRepository Scope/Context 3変更を丸ごとコピーしない。

## 受け入れ条件

- [x] 入力Sourceを正式Ticketへ対応付け、受入済み範囲だけをPRへ含める。
- [x] 公開Protocol固定依存、Ownerの必要型検査/build/対象Test/Lintと、隔離awop_testの進捗/基準Draft/コードグラフ/Taskless確認Gateを満たす。全体回帰はPR CIへ委譲できる。
- [x] 仕様とRuntime4RepositoryのPRのURL/Base/Head/差分/CIを確認し、Sourceに秘密値、生ログ、ローカル絶対Path、配布物を含めない。
- [x] 通常checkoutとSession worktreeのSource・追加変更を保存し、PR Commitを基準へ進めて公開分を未Commit差分から除外する。Sourceの残差分とbyte保全を確認する。

## 対象外と権限

新機能、仕様チャットの新規Map/Repository Scope契約、他Taskの指示保守、GitHub PRのMerge/Force Push、署名/公証/配布再実行、Installed Runner/稼働Serverの再起動、実AI会話、開発/本番DBの変更。利用者の依頼はAWOP仕様/Runtime4RepositoryへのCommit/Push/PR作成と、動作を維持したローカル差分整理を含む。外部へ送信するのは限定Source/正式Ticket/要件/検証概要。WorkerはCommit/Push/外部送信を行わず、Coordinatorが担当する。

## Coordinator最終受入

仕様PR #248（main）、Protocol #16（main）、Control Plane #136（develop）、Runner #52（main）、Web #41（develop）を作成し、限定差分・Head・競合なしを確認した。Protocol/Web/Runnerの公開Head CIはSUCCESS。Control Planeの全体CIは取得時IN_PROGRESSであり、成功とは扱わずPR CIへ引き継ぐ。仕様PRにはCI checkがない。

型検査/compile/Build/対象LintはOwner Evidenceを採用。Protocol128件、Web175件、Runner全737件中736成功・1 skipと対象Integration11件全成功、Control Plane対象65件と隔離PostgreSQL27件全成功を確認。DBのQuery Engine欠落は公式generateで復旧し、製品Source変更なしで認可・競合・rollback・env除外・Code Graph/確定Evidenceを検証した。

通常checkoutのProtocol/Control Plane/Runner/WebをそれぞれのPR Commitへ進め、4Repositoryすべて未Commit差分ゼロを確認。Sessionは同じ基準へ進めたうえで、作業中のRepository Scope/Context 3/Impact Analysis追加Sourceをbyte単位で保持した。依存の固定SHAと受入済みProtocol修正/進捗Sourceの限定反映以外はSourceを変更しない。仕様RepositoryもPR基準へ進め、その他の文書・指示保守・未公開の検証Summaryを保持した。

基準は未MergeのPR Commit。GitHub Merge/Force Push、Server再起動、開発/本番DB、署名/配布の変更は行っていない。ローカル保全記録はacceptance-artifacts/AWOP-09-19-C19-R14のlocal-baselineとspec-baselineに保持する。
