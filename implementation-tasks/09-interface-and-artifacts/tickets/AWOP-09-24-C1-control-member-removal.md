# AWOP-09-24-C1: 管理者による参加者削除API

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 親：AWOP-09-24
- 所有Repository：awop-control-plane
- 依存：AWOP-09-24-C0（既存Project Access PortのServiceと固定Fixtureで先行し、Browser契約接続後に受入）
- 対応要件：requirements/02-project-access.md §4.6

## 目的

現在の管理者だけがProject参加を解除できるServer操作を接続する。

## Write Scope

- `src/app/api/projects/[projectId]/members/`
- `src/control-server/project-access/`
- `src/auth/server-runtime-owner.ts`
- `src/auth/server-production-runtime.ts`
- `src/control-server/persistence/`（参加解除の既存Adapter接続のみ）
- `tests/integration/awop-09-23-member-removal/`
- `tests/unit/awop-09-23-member-removal/`
- `tests/unit/awop-09-23-member-removal.test.ts`（同じ参加者解除の局所Test）

## 受け入れ条件

- [x] 本番APIから既存Project Access mutationを呼び、参加解除を永続化する
- [x] 現在の管理者権限、CSRF、Project Scopeと対象の現在VersionをServerで検査する
- [x] 最後の管理者を失う操作、同時変更、二重要求を安全に扱う
- [x] Browser／Runnerの対象Project権限を失効し、既存Taskを安全に待機させる
- [x] 他Projectの参加／Runnerを維持し、既存Requester／承認者不在規則に従う
- [x] 専用awop_testで認可・競合・Rollback・失効を確認する

## 対象外

本人脱退UI、ユーザーアカウント削除、Project全体の削除、GitHub／Localファイル変更。

## READYとCoordinator Handoff

### 旧09-23-C1 attempt-01からの継続

旧番号のReportをpartialで回収済み。実差分9 Pathは保持済みで、型検査・Build・局所20件・既存Project Access回帰12件成功を確認。既存Source／Testの09-23名称は改番だけのために書き換えず、このTicket Scopeで継続する。残件をまとめて修正する：受入済みC0 tarballを公開entrypointへ接続し、確認Snapshot取得・正式入力／結果を提供する。本番waiting-event adapterがactive Taskで常に拒否する配線を既存WAITING consumer／portへ接続し、参加解除時の失効・WAITINGをtransaction内で成立させる。失効だけを成功にせず失敗時rollbackと他Project保持を確認する。任意のStyle変更や汎用Frameworkを追加しない。DB GateはCoordinatorが実施するため、実行に必要な対象Test／条件をReportへ残す。実装と局所確認をまとめて完了させ、未実行DBを成功と報告しない。

### C0受入済みの入力

C0 attempt 2を受入済み。Protocol Group Commit 14ae475とC0 Ticket記載の永続ローカルtarballを使用できる。公開entrypoint `@awop/protocol/browser-api` の参加者解除入力・確認Snapshot・結果を接続し、独自DTOを複製しない。tarballはchecksumを照合し、検証に必要なローカル依存としてだけ使用する。package.json／lockfileへ絶対Pathやfile依存を残さず、GitHubへ接続しない。既存Protocol差分を消去しない。実APIのMethod／Pathと確認Snapshotの取得経路をReportへ明記し、C3へ引き渡す。

C14回帰は再受入済み。利用者は管理者による参加者削除を承認済みで、最後の管理者保護と権限失効の既存Portがある。C0契約接続前は既存mutationを使うServer Serviceと認可の実配線を先行する。正式Browser契約へ接続するまでpartialとし、独自の公開契約を確定しない。Host指定実行先を使用し、Coordinatorが差分を専用09-23 Groupへ同期する。比較用Control Plane Groupは5cbe802で既存Snapshotを保全済み。全体stage・Commit・Branch切替はしない。専用DB GateはCoordinatorが安全Scriptで実行する。Project削除C2は共有Scopeのため同時実装しない。

## 改番履歴

利用者指定によりAWOP-09-23からAWOP-09-24へ改番。旧番号のWorker attempt／Report／Summaryは監査記録として保持し、同じ成果を引き継ぐ。既存Group Branch・Test Path・ローカル配布実体の名称は履歴として維持する。


## Coordinator Review（24 attempt 01）

12 PathのReportをpartialで回収。C0契約、確認Snapshot GET、本番DELETE、transaction内の権限失効／WAITING配線を確認。局所30件成功、DB 5 skipは未受入。Coordinatorが許可済みHostで専用awop_testの固有schemaへmigrate deployして実行した結果、Test初期化後のrestoreGeneration.create(generation 0)がUnique constraintで失敗し、操作本体には到達しなかった。Migration初期DataとFixtureを整合させ、現在世代を既存規則で取得するか専用schemaの既存初期値を適切に利用する。安全guard／cleanupを削除して通さない。

次回は上記Fixture修正と必要な実DB否定系をまとめる。現DB Testはrollback・失効・WAITING・重複・他Project維持を一連で確認するが、非管理者拒否・古いProject／Membership version・最後の管理者保護・同時更新の実DB EvidenceもACに従って提供する。成功済み全体1488件は繰り返さず、変更したFixtureと局所境界のみ検証する。DB実行はCoordinatorへ同じ入口を返す。現在のC1差分を上書き／全体stageせず、C2の共有Scope実装はこの修正完了後に進める。


## Coordinator Acceptance（attempt 02）

attempt 01の本番12 Pathとattempt 02のFixture修正を確認し専用Groupへ保全。C0入力／結果・管理者認可／CSRF・Snapshot取得・Serializable transaction・対象ProjectのBrowser／Runner権限失効・transaction-bound WAITING配線を確認。型検査・局所26件成功を継承。Coordinator Hostの専用awop_test固有schemaで実DB4/4成功、fail／skip 0。rollback、非管理者拒否、Project／Membership古いVersion、最後の管理者保護、同時要求、重複、他Project維持、Task／Execution WAITINGを確認。Project削除とWeb接続はC2／C3が所有する。旧全体Testの無関係migration-baseline失敗は本件成功へ含めず、最終統合Gateで扱う。
