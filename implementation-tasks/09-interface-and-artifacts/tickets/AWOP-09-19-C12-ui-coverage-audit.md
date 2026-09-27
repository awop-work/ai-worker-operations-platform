# AWOP-09-19-C12: 実装済み利用機能のUI網羅監査

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：[02](../../../requirements/02-project-access.md) 4、[03](../../../requirements/03-request-contract.md) 6、[09](../../../requirements/09-interface-and-artifacts.md) 14〜16
- 親：AWOP-09-19
- 依存：なし
- 所有Repository：`awop-web`

## Dispatch準備

利用者から「実装済みだがUIに出ていない機能もすべてUIにする」と追加要望があった。現在の正式要件と受入済みRuntime／Webをread-onlyで照合する。Web Group Branchは`coordination/awop-09-19-ui-review-followup`。本Ticketは監査だけで、Product Code・Requirement・他Ticketを編集しないため、実装中のC9-R1／C11-D2とWrite Scopeが競合しない。専用DB・外部接続は不要。Worker-3 attempt-01へ`none`／`web`でDispatch済み。

## 目的

実装済みの利用者向け機能と現在のWeb UIをRequirement根拠付きで照合し、UI不足を漏れなく実装Ticketへ分解するための判断材料を作る。

## Write Scope

- Product Source／Requirement／他Ticketの変更なし。所見とEvidenceはWorkerのcoordination reportへ記載し、Coordinatorが正式Ticketへ反映する

## 対象

- `awop-web`のPage・Interactive Componentと、`awop-control-plane`の利用者向けAPI／Workflowを突き合わせる
- `awop-runner`／`awop-protocol`はWebの操作や表示に関わる公開境界だけを確認し、Runner機械間Protocol全体をUI対象にしない
- 要件がUI提供を求める機能について、`実装済みか`、`UI表示・操作済みか`、`権限／状態／Errorの表示`、`Evidence Path`を一覧にする
- UI不足、部分表示、UIあり、未実装、要件上UI対象外、既存Ticketで進行中に分類し、未表示候補ごとに提案Scope・Owner Repo・依存・ACを報告する
- AWOP-09-19-C9-R1、C11-D2、C11-D3は進行中として記載し、重複Ticketを提案しない

## 対象外

- Product Code、要件、正式Ticketの変更。新しいUIの実装
- Health、Runner Session／Credential／Claimなどの機械間API、内部Persistence／Audit保管など、Requirementが画面表示を求めない処理のUI化
- 要件で明示的に禁止されているArtifact Restore／Export、未実装機能の捏造、外部サービス接続

## 受け入れ条件

- [x] 要件でWebから提供する利用者向け操作・閲覧機能を、Runtime実装とWeb UIのPathを示して照合できる
- [x] 未表示候補と既存UI・未実装・進行中・仕様上対象外を区別し、権限と状態の不足も記録する
- [x] 候補ごとに実装Ticketとして使える最小のScope、Owner Repository、依存、AC案を提示する
- [x] WorkerはProduct Source／Requirement／他Ticketを変更せず、CoordinatorがReportをformal Ticketへ転記する

## 検証

- [x] Requirement ID、Route／Component Path、現行Ticket状態のEvidenceをCoordinatorが確認する
- [x] `git diff --check`（仕様RepositoryのTicket作成・更新後）

## 実装メモ

Requirementに画面化の根拠があるかを基準にし、HTTP Routeが存在するだけでユーザー向け機能と判定しない。Artifact Restore／Exportなど明示的な対象外を復活させない。

## Coordinator Review

- C12 attempt-01 Reportを確認し、`requirements/02-project-access.md` 4.2〜4.3、`requirements/03-request-contract.md` 6.1〜6.3、`requirements/09-interface-and-artifacts.md` 14.1〜14.3／16.3と照合した。
- Webに存在するRequest Detail、Task Detail、Project Settings、本人Runner、Human Gate、Map Summaryの画面Pathと、Control PlaneのRequest／Invite／Role API Pathを確認した。Baseline初期解析のBrowser実行経路とRepository Map／Code Graph・Impact MapのBrowser読取経路が未確認である点もReportと一致した。
- 未表示候補はRequest Intake／非公開Request一覧、Invite参加、Projectメンバー管理、Baseline初期解析、Workflow Graph、Repository Map／Code Graph・Impact Map。C9-R1、C11-D2、C11-D3は既存Ticketを継続し、Artifact本文のDownload／Export／Restore UIは追加しない。
- Workerの変更Pathはなく、監査範囲の`git diff --check`成功を確認した。formal Ticketの更新後にも仕様Repositoryで`git diff --check`を実行した。
