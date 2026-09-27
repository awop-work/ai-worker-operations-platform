# AWOP-09-19-C11: Project自動化設定とFinalizer実行経路の接続

- 状態：DONE
- 優先度：P1
- 見積もり：24人日（子Ticket合計）
- 対応要件：[04](../../../requirements/04-workflow.md) 7.7、[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親：AWOP-09-19
- 依存：AWOP-09-19-C5、AWOP-04-09、AWOP-04-10
- 所有Repository：`awop-protocol`、`awop-runner`、`awop-control-plane`、`awop-web`

## 目的

Project設定画面の三つのON／OFFを本番Finalizerへ接続し、Task担当者の手動操作を含むCommit・Push・Draft PRを共通の安全経路で完了できるようにする。

## 実行単位

本Ticketは親Ticketとして、次の子Ticketの成果を統合する。各実装は子TicketのWrite Scopeに限る。

| ID | チケット | 工数 | 依存 | 状態 |
| --- | --- | ---: | --- | --- |
| AWOP-09-19-C11-D0 | [Runner Finalizer Protocol契約](./AWOP-09-19-C11-D0-finalizer-protocol-contract.md) | 2 | AWOP-04-09、AWOP-04-10 | DONE |
| AWOP-09-19-C11-D1 | [RunnerのGit Finalizer実行](./AWOP-09-19-C11-D1-runner-finalizer-operations.md) | 5 | D0、AWOP-05-06、AWOP-05-07 | DONE |
| AWOP-09-19-C11-D0-R1 | [Finalizer配送Protocol契約](./AWOP-09-19-C11-D0-R1-finalizer-delivery-protocol.md) | 2 | D0、D1 | DONE |
| AWOP-09-19-C11-D0-R2 | [Finalizer配送Protocol Revisionの永続化](./AWOP-09-19-C11-D0-R2-finalizer-delivery-protocol-revision.md) | 2 | D0-R1 | DONE |
| AWOP-09-19-C11-D1-R1 | [Runner本番Finalizer Session接続](./AWOP-09-19-C11-D1-R1-finalizer-production-session.md) | 3 | D0-R1、D1 | DONE |
| AWOP-09-19-C11-D1-R2 | [Runner Finalizer成果のGroup Branch実体化](./AWOP-09-19-C11-D1-R2-finalizer-group-branch-materialization.md) | 2 | D1、D1-R1、C26 | DONE |
| AWOP-09-19-C11-D2 | [Control Plane Finalizer接続](./AWOP-09-19-C11-D2-control-plane-finalizer.md) | 5 | D0-R1、D0-R2、D1、D1-R1、C5、AWOP-04-09／04-10 | DONE |
| AWOP-09-19-C11-D3 | [Taskの手動Finalizer操作](./AWOP-09-19-C11-D3-task-finalizer-controls.md) | 3 | D2、C3 | DONE |

## 対象

- [x] VerifierとEvaluatorの合格後に本番Finalizerへ接続し、Commit・Push・Draft PRそれぞれの実行直前にC5のProject設定読取境界を使う
- [x] ONは該当操作の自動実行を許し、OFFは自動実行を開始せず、Task担当者の手動操作を利用できる
- [x] 後段だけONでも前段未完了を自動補完せず、既存の検証Snapshot、Operation ID、再送、Audit、安全停止を共通経路で守る
- [x] 設定がない、読めない、またはProjectが一致しない場合は外部Git操作前に停止する

## 対象外

- 設定の保存API・Project設定Toggle（C5／C9）、Force Push、自動Merge
- 本Ticketと無関係な汎用Workflow Engine

## 受け入れ条件

- [x] 通常Projectの初期OFF、Demo Projectの初期ON、および保存後の各設定が本番の三操作判断に反映される
- [x] OFFで自動操作は始まらず、Task担当者の手動操作は自動実行と同じ安全検査を通る
- [x] 設定取得失敗、前段未完了、古いSnapshot、Project越境では外部Git操作が起きない

## 検証

- [x] Protocol、Runner、Control Plane、Webの対象Testと否定系を通し、最終統合SnapshotのTypecheck、Lint、`git diff --check`を確認する

## Group Branch

AWOP-09-19のCanonical Group Branchを使う。各Repositoryのtarget、Group Branch、開始Baseは親TicketのGroup Branch記録に従う。自動実行と手動実行の同一性、Task担当者の認可、外部Git書込みの安全条件を親受入で再確認する。

## Coordinator Review

- attempt-02 Reportは、子Ticket D0〜D3の最終成果がGroup Branchへ入る前に作成されたpartialであり、そこで報告されたProduction Finalizer Route／Protocol不足を最終Snapshotの判定には使わない。その後D0、D1、D0-R1、D0-R2、D1-R1、D2、D3がそれぞれ受入済みになった。全子Ticketと既存C5がDONEであり、親ACに対して現在の統合SnapshotでProduction接続と自動／手動同一安全経路を再検証する。
- 親Ticketの最終Reviewは子Ticketをすべて受け入れた後のGroup Branchで行う。Control Plane `6385249`、Runner `678682e`、Protocol `651408c`、Web `2e75372c`が現行Headで、C20は画面の最終受入中だがC11-D3の手動Finalizer操作は受入済み。C11の残作業はC5設定のON／OFF、本番配送、手動操作の同一安全経路、設定取得失敗・前段未完了・古いSnapshot・越境の否定系を現行Snapshotで照合することである。実装変更が必要なら子TicketのWrite Scopeと重複を確認してから正式なFollow-upを切る。
- Control Planeの統合Head `6385249`でC11 Unit Test 22/22、専用`awop_test` DBの隔離Schemaを使うIntegration Test 3/3（skip 0）をCoordinatorが再実行した。通常Project／Demo Projectの設定値、手動と自動の共通境界、前段未完了・古いSnapshot・Project越境・CSRF／非担当者・再送／WAITING継続の否定系を確認した。Testは実GitHubへ書き込まない。Runner／Protocol／Webの子Ticket固有検証は各受入記録を参照し、親の最終統合Gateを残す。
- 統合判定でControl Plane `6385249`、Runner `678682e`、Protocol `651408c`、Web `2e75372c`の各Group Branch Headと四Repositoryの`git diff --check`を確認した。Control PlaneとWebの全体Typecheck・Lintは成功したが、Runner Headの履歴はC26の2 Commitだけで、受入済みD1／D1-R1の`src/finalizer/`、`src/transport/`、専用Testが存在しない。Runnerの現行`tsconfig.json`も`src/`をCompile対象に含めない。したがって子Ticketの過去の作業ツリー検証を最終Group BranchのEvidenceに流用できず、親のDONE判定を取り消した。D1-R2で受入済みFinalizer成果を現行Layout／C26と両立する形でGroup Branchへ保存し、Production Sessionと初期解析の回帰を同一Headで確認する。
- D1-R2のRunner Head `d504025f930dc0f2d39140602061ed5107a9fc8d`でFinalizer／Transport本体と専用TestをGit treeへ保存した。Production Hostからの起動接続、C26初期解析Compositionの維持、Typecheck、対象37件、Unit 324件、Integration 41件、Build、差分checkを同一Headで確認した。Control Plane `6385249`のC11 Unit 22/22、専用DB Integration 3/3（skip 0）、Web `2e75372c`のC11-D3操作受入、Protocol `651408c`の子Ticket受入と合わせ、全子Ticketと親ACを満たした。実GitHub操作はLocal Test対象外。
