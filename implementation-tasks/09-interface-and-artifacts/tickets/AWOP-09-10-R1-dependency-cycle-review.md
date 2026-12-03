# AWOP-09-10-R1: Audit／Project Scope依存循環レビュー

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（レビュー）
- 種別：依存関係レビュー
- 対応要件：`requirements/02-project-access.md` 4.5、`requirements/09-interface-and-artifacts.md` 16.4
- 対応AC：該当なし（実装開始Gateの整合確認）
- 親チケット：AWOP-09-10
- 依存：AWOP-02-07-D0、AWOP-02-07-D1、AWOP-13-15

## 目的

AWOP-09-10-C0、AWOP-02-07、AWOP-02-07-D3、Invite Audit契約の依存を正本から再構成し、実際の循環依存か、親Ticket表記による見かけ上の循環かを判定する。

## Write Scope

- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-10-R1/`

新規Summaryを一つだけ作成する。Product Source、Test、Schema、Migration、正式Ticket、Ticket状態、領域README、`implementation-tasks/EXECUTION_ORDER.md`、要件、ADR、Runtimeは変更しない。

## 対象

- [x] 正式Ticket、要件、実行順、Decision、関連Summaryから明示依存・実装依存・受入／Evidence依存を区別して依存Graphを作る
- [x] AWOP-09-10-C0 → AWOP-02-07 → AWOP-02-07-D3 → AWOP-09-10契約の各Edgeについて、根拠Pathと成立条件を確認する
- [x] 循環が実在する場合は、要件とACを変えない最小の依存修正候補と、その候補を採用できる根拠・未確認事項を示す
- [x] 循環が見かけ上だけの場合は、固定済みContract／Mockで開始できる範囲と、正式Ticketへ明記すべき開始Gateを示す
- [x] AWOP-09-10-C0とAWOP-02-05-D1をREADY判定するための次Actionを分けて示す

## 対象外

- Product実装、Test実装、Schema／Migration変更
- 正式Ticket、依存、状態、実行順、要件、ADRの修正
- Audit Event分類、Project Scope、Invite lifecycleの新仕様決定
- 外部Service接続、GitHub操作、Commit、Push、PR作成

## 受け入れ条件

- [x] 各依存EdgeがRepository相対PathのEvidenceと明示依存・実装依存・受入／Evidence依存の種別を持つ
- [x] 循環の実在／非実在が、親Ticketと子Ticketの開始・完了Gateを区別して判定される
- [x] 修正候補が要件・ACを拡張せず、変更対象となる正式Ticketと理由を特定している
- [x] 未確認の契約、Mock、Audit分類を成立済みと推測していない
- [x] Summary以外のRepository変更がない

## 検証

- [x] `rg`によるTicket ID、依存、契約参照の照合
- [x] `git diff --check`
- [x] `git diff --name-only`でWrite Scope外の変更がないことを確認

## 実装メモ

変更禁止のreviewとして実行する。Summaryは`implementation-tasks/summaries/README.md`に従い、Raw Logや完全なDiffを記録しない。依存修正はCoordinatorがReview結果を受け入れた後に別途行う。
