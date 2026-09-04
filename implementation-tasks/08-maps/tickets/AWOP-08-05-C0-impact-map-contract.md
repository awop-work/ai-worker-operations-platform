# AWOP-08-05-C0: Impact Map関連付けContract

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.1から13.3、13.10、13.12
- 対応AC：AC-09、AC-15
- 親チケット：AWOP-08-05
- 依存：AWOP-08-04

## Write Scope

- `src/control-server/analysis/impact-map-contract.ts`（新規）
- `tests/unit/awop-08-05-impact-map-contract.test.ts`（新規）
- `implementation-tasks/summaries/AWOP-08-05-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存の`src/control-server/persistence/map-constraints/`、`src/control-server/analysis/generic-analyzer.ts`、`change-set-draft.ts`、`change-set-draft-ingress.ts`、Map／ImpactのPrisma Schema／Migration、Supervisor Adapter、既存Test、`package.json`、既存tsconfig、新しいTicket固有tsconfig、Ticket statusは変更しない。既存のMap Node／EdgeとProject／Version型を参照し、Impact Mapの関連付けContract、PROPOSED／確定済み／未確認の区別、関連範囲の入力制約だけを定義する。Supervisor連携、永続化、Generic AnalyzerのFeature／Use Case確定が必要になった場合は実装を広げずCoordinatorへ返す。

## 目的

機能、画面、フォーム要素、API契約、DB上の意味をCode Graphへ関連付けるImpact Map Node／Edge Contractを定義する。

## 対象

- [x] Impact Map Node種別とCode Graph Edge種別を定義する
- [x] implements、consumes等の関連付け変更案を定義する
- [x] 既存Node参照とPROPOSED Node提案を区別する
- [x] 機械判定できない関係を未確認として表現する

## 受け入れ条件

- [x] Generic AnalyzerがFeature名やUse Caseを自動確定しない
- [x] PROPOSEDと確定済みNodeを区別できる
- [x] SupervisorがNode IDやVersionを直接変更できないContractになる

## 検証

- [x] 関連付けSchema Unit Test

## Coordinator Review

Report、Summary、実差分を突合し、Impact／Code Graphの語彙、`IMPLEMENTS`／`CONSUMES`、`PROPOSED`／`CONFIRMED`／`UNCONFIRMED`、既存Node参照、関連範囲上限、Server所有ID／Versionの拒否が本TicketのWrite Scope内で実装されていることを確認した。対象Unit 5件、対象ESLint、`git diff --check`が成功している。Repository-wide spikes typecheckの既存Scope外エラーと、Supervisor／永続化接続はC1へ委譲する。
