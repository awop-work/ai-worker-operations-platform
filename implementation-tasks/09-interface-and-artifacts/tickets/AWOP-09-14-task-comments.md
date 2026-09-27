# AWOP-09-14: Taskへのコメント登録と表示

- 状態：DONE
- 優先度：P1
- 見積もり：15人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 依存：AWOP-09-03、AWOP-09-01、Web画面はAWOP-09-13-R2の受入済み成果
- 所有Repository：`awop-control-plane`、`awop-web`

## 目的

Project参加者がAWOP画面のTaskへテキストコメントを登録し、Task単位の履歴として読めるようにする。

## 対象

- [x] TaskとProjectに紐付くCommentを永続化し、投稿者・投稿日時・本文を時系列で取得する
- [x] Project参加者全員（VIEWERを含むTask閲覧可能者）の閲覧・投稿を認可し、Project越境を拒否する
- [x] Task Detailで既存コメントの閲覧と新規投稿、送信中・失敗・再試行を扱う
- [x] 既存のTask状態、Workflow、Human Gate、Request Chat、Dashboard Read Modelを投稿で変更しない

## 対象外

- コメントの編集・削除、添付、メンション、通知、外部IssueやGitHubへの送信
- Runtime WorkerのReport、正式実装Ticket Markdownへのコメント機能

## 受け入れ条件

- [x] 認可済みProject参加者がTask Detailでコメントを登録し、再読込後も本文・投稿者・投稿日時を時系列で確認できる
- [x] Project外、認証なし、存在しないTaskへの閲覧・投稿が安全に拒否される。POSTはsame-origin／CSRFを守る
- [x] 空白だけ・制限超過・不正な本文をServerが拒否し、UIは内容を失わずに失敗と再試行方法を示す
- [x] VIEWERを含むTask閲覧可能なProject参加者が投稿でき、担当者だけに限定されない
- [x] コメント登録だけではTask Version・状態・Workflow・Human Gate・Request Chatに副作用がない
- [x] Desktop／390px、長文、Keyboard／Focus、reduced-motionで表示と投稿を操作できる

## 検証

- [x] 子Ticketの局所Test・Migration・実DB・認可境界Evidenceと差分を確認する
- [x] Control PlaneとWebの統合Snapshotでsame-origin GET／POST、失敗復帰、再読込後の永続性を確認する
- [x] 所有RepositoryのTypecheck・Lint・対象Test・Build、`git diff --check`

## 分割済み子チケット

| 子 | 人日 | 所有Repository | 依存 | 状態 |
| --- | ---: | --- | --- | --- |
| [AWOP-09-14-C0](./AWOP-09-14-C0-task-comment-store.md) | 4 | `awop-control-plane` | AWOP-09-03、Task／Membership Schema | DONE |
| [AWOP-09-14-C1](./AWOP-09-14-C1-task-comment-api.md) | 4 | `awop-control-plane` | C0、AWOP-09-01-C1 | DONE |
| [AWOP-09-14-C2](./AWOP-09-14-C2-task-comment-web.md) | 3 | `awop-web` | C1、AWOP-09-13-R2 | DONE |
| [AWOP-09-14-I1](./AWOP-09-14-I1-control-plane-build-gate.md) | 2 | `awop-control-plane` | C1 | DONE |
| [AWOP-09-14-I2](./AWOP-09-14-I2-task-comment-browser-integration.md) | 2 | `awop-control-plane` | C0／C1／C2／I1 | DONE |

## Coordinator起票（2026-09-24）

利用者は「AWOP画面内のTask」へのコメント登録を指定し、投稿者はProject参加者全員とした。現行のTask Detail APIはGETのみで、Human Gate判断理由とRequest Chatは別の業務記録である。新しいTask Commentをそれらへ流用せず、Project／Task Scopeの永続記録として追加する。WebのR2共有FileとC2は同時編集せず、R2受入後に開始する。Group Branch／Runtime Worktree・未完了の実装依存を確認してから子Ticketを`READY`へ進める。

## Group Branch準備（2026-09-24）

Control PlaneのIntegration targetは`main`（開始時HEAD `234847ca7dc6109f3ad1959a4a7492c686f1ee15`）とし、`coordination/awop-09-14-task-comments` Branchを同Commitから作成した。所有者は本GroupのCoordinatorとする。RuntimeのControl Plane Session Worktreeはまだ作成していない。C0→C1は同Repositoryの逐次実装、C2はR2受入済みWeb Snapshotから開始する。仕様Repositoryの09-13作業BranchとWeb Worktreeは未完了差分があるため、この時点ではAgent Sessionを09-14へ切り替えず、子Ticketを`BACKLOG`に保つ。

## Coordinator C0開始判断（2026-09-24）

AWOP-09-13の親・R2〜R4を受け入れ、Web Group Branchへ`9b65aaed8726ed3e686f25922065cc2910bc7690`をCommitした。仕様Repositoryも`7626101d789862fafb49adfb4d9fc4fa6a81ab68`で受入記録と本Group TicketをCommitした後、全Worker IDLEかつWeb Worktree cleanを確認して、仕様Repositoryを専用`coordination/awop-09-14-task-comments` Branchへ切り替えた。この仕様Branchは受入済み09-13仕様CommitをBaseとする。Webの同名Branchは受入済み09-13実装Commitから作成し、C2の入力として固定した。Control Planeの同名Branchは上記`main` Baseのままである。AWOP-09-03とAWOP-09-01はDONE、Task／Project／User Schemaは存在し、ローカルPostgresが稼働する。C0のMigration・永続化・Fresh Test DBとC1／C2のScopeは重ならないため、C0を`local-test-db`で先行する。

## Coordinator C0受入（2026-09-24）

C0のTask Comment Schema・Migration・Repository・否定系Testを受け入れた。専用`awop_test`をFresh resetして全Migrationを適用し、最終差分の実DB Integration Testは2件成功・skip 0件。Project／Task越境、Task不存在、空白・長文、同時Append、保存失敗時のRollbackとTask状態不変を確認した。C0を`DONE`とし、C1の認可付きAPIへ進む。

## Coordinator C1受入（2026-09-24）

C1のsame-origin GET／POST、既存Task Detailと同じProject閲覧認可、CSRF／Origin、入力否定系、Production Compositionの差分を確認した。専用`awop_test`をFresh resetし、GET→POST→GETとProject／Task境界の実DB Integration Testは2件成功・skip 0件。VIEWER／MEMBER／PROJECT_ADMINのRoute Unit Testと既存`PROJECT_VIEW`権限契約も確認した。C1を`DONE`とする。Control Plane全体のNext.js `_global-error` Prerender失敗はC0時点から残り、C1 RouteのCompile／Typecheckは成功している。全体Build完走を親の統合Gateへ保持する。

## Coordinator C2開始判断（2026-09-24）

C1とAWOP-09-13-R2の受入を確認した。Web Session Worktreeは09-13受入Commitから分岐した本Group Branchへcleanな状態で切り替えた。C2のUI・API Client専用ScopeはControl PlaneのC0／C1成果と別Repositoryであり、同時編集競合はない。

## Coordinator C2受入（2026-09-24）

C2のAPI Client、Task Detail接続、コメント専用Component・Logic、対象Testの差分を確認した。Parser／Render／Interaction、Typecheck・Lint・Web Buildが成功した。CoordinatorがChromeで実Component・実CSSを1440px／390px、長文、空履歴、POST失敗・再試行成功、Keyboard／Focus、reduced-motionで確認した。C2を`DONE`とする。実Server／DBを通したWebとControl Planeの統合確認、およびControl Plane全体Build完走は親Gateに残す。

## Coordinator Build Gate切出し（2026-09-24）

Control Planeの既定BuildはCompile／Typecheck後のPrerenderでNext.js `Expected workStore to be initialized`により失敗する。親Gateを満たすため、既存Auth／Instrumentationを維持した修復をAWOP-09-14-I1へ切り出す。実Server／DBとWebの統合操作はI1受入後にCoordinatorが確認する。

## Coordinator I1受入（2026-09-24）

Control PlaneのlockfileはNext.js 16.3.4だったが、実インストールのみ16.3.1だった。Workerが既存lockfileにオフラインで整合した後、Source／lockfile変更なしで既定BuildのPrerenderが完走した。Web／Test Typecheck、Lint、Task Comment 9件とAuth 19件の対象Testも成功した。I1を`DONE`とし、実Server／DBとWebの統合操作を親Gateとして確認する。

## Coordinator統合Gate準備（2026-09-24）

既存C1実DB TestとC2実画面確認を一続きのWeb操作で接続するため、専用Test DB限定のローカル検証HarnessをI2へ切り出す。実DBを通したWeb画面のPOST・再読込・失敗復帰はI2のHarness受入後にCoordinatorが確認し、親のACと検証を閉じる。

## Coordinator統合受入（2026-09-25）

C0のMigration・永続化、C1の認可・CSRF・否定系、C2のUI・表示品質、I1のControl Plane既定Build、I2のWeb実画面・実DB統合をすべて受け入れた。I2のC1／I2実DB Testはpass 4・skip 0。Chromeの既存Web画面でVIEWER投稿、再読込後の履歴、503失敗時の本文保持と再試行、Task状態不変、390pxの横はみ出しなしを確認した。C2でDesktop／390pxの長文、Keyboard／Focus、reduced-motionも確認済み。同じ製品Snapshotで成功済みの全体Build・Typecheck・Lintは繰り返さず、I2の対象Typecheck・Lint・Compileと最終差分確認で補完した。
