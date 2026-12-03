# AWOP-09-01-C0: 内部API Schema・Version・Error契約

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.1
- 対応AC：AC-03、AC-08、AC-13、AC-17、20.1
- 親チケット：AWOP-09-01
- 依存：AWOP-01-02

## 目的

BrowserとRunnerが共通利用するRequest／Response／Error／Schema Version／Size上限を一つの内部API契約として固定する。

## Write Scope

- `src/shared/internal-api-contract.ts`
- `tests/unit/internal-api-contract.test.ts`
- `tsconfig.repository-remaining.json`のC0 Test登録部分だけ
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-01-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ
- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-01-internal-api-contracts.md`（Coordinator作成済みの依存／開始記録。Workerは変更しない）
- `implementation-tasks/EXECUTION_ORDER.md`（Coordinator作成済みのW7 Gate記録。Workerは変更しない）

`src/shared/contracts.ts`の共通Envelopeは利用するだけで変更しない。API Route、認証Middleware、Project Scope、Domain Source、`package.json`は変更しない。

## 対象

- [x] RequestとResponseの共通Schemaを定義する
- [x] Error Codeと公開可能なError Payloadを定義する
- [x] Schema Versionと未対応Version時の拒否規則を定義する
- [x] Payload Size上限と検証順序を定義する
- [x] Operation ID等の共有Envelopeとの結合を定義する
- [x] Server検証とClient型が同一Schemaを参照できる構成にする
- [x] Secret、Token、ローカル絶対PathをErrorへ含めない契約をTestする

## 対象外

- Browser Session／Runner Credentialの具体的Middleware
- 各EndpointのProject Scope認可
- 各Domainの状態変更規則、外部API Token

## 受け入れ条件

- [x] BrowserとRunnerが同じSchema VersionとError規則を利用できる
- [x] 未対応Versionと不正Payloadを状態変更前に拒否できる
- [x] Size上限超過を状態変更前に拒否できる
- [x] ErrorへSecret、Token、ローカル絶対Pathを含めない

## 検証

- [x] API Schema契約Test
- [x] Version、Payload不正、Size上限の否定Test
- [x] Error PayloadのSecret／Token／絶対Path非含有Test

## 実装メモ

一つのSchema定義からServer検証とClient型を共有し、Browser用／Runner用に契約を複製しない。C1が認証境界とProject Scopeを接続する。

Ticket IDに依存するnpm commandは追加せず、既存の汎用Build／Test入口または直接Commandで検証する。AWOP-02-07はC0の共通Schema／Version／Error／Size契約の実装依存ではなく、C1の認証・Project Scope結合Gateとする。

## Coordinator実行記録

- 開始Wave：W7
- Integration target：`main`（開始時ref：`5bd0b1a`）
- Group Branch：`codex/awop-09-01-c0`
- Scope：共通API契約とそのUnit Testだけを予約し、C1の認証／Project Scope、他の進行中TicketのSourceと分離する

## Coordinator Review

- 2026-08-30 UTC：共通Schema、Version拒否、Error安全化、UTF-8 Byte計測、対象9件を含む共有契約Test 25件PASSを確認した。
- Ticketは`IN_PROGRESS`を維持する。正本に具体値がないPayload上限を固定1 MiBとしており、未承認の製品仕様を追加している。固定既定値を削除し、承認された上限を明示的な設定またはLimit Profileとして渡す契約へ修正するまで受け入れない。
- 2026-08-31 UTC：固定1 MiB既定値の削除、明示`InternalApiLimitProfile`の有限入力検査、Request／Response／Serialization全境界への適用を実差分で確認した。Coordinator側でも対象Buildと共有契約26 Test、`git diff --check`の成功を確認し、未対応Version、不正Payload、Size超過、Error非開示の受け入れ条件を満たすため完了とする。
- 2026-08-31 UTC：PRレビューで、stateful `toJSON()` が検証時とwire serialization時に異なる値を返すとPayload Size上限をバイパスできる指摘を受領した。実送信表現を一度だけ確定して同じ表現をSize検査・送信へ使う修正と回帰TestをReview Follow-upとして再開する。
- 2026-08-31 UTC：PayloadのJSON表現を一度だけ確定してサイズ検査・wire送信へ共有する修正、stateful `toJSON()`回帰Test、関連27件PASS、Typecheck／Build／Lint／`git diff --check`成功をCoordinatorが確認し、Review Follow-upを受入済みとする。
