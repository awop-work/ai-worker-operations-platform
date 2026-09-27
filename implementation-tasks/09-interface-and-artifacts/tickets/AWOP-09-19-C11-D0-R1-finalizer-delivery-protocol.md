# AWOP-09-19-C11-D0-R1: Finalizer配送Protocol契約

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：[04](../../../requirements/04-workflow.md) 7.7、[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親：AWOP-09-19-C11
- 依存：AWOP-09-19-C11-D0、AWOP-09-19-C11-D1
- 所有Repository：`awop-protocol`

## Dispatch準備

AWOP-09-19-C11-D0／D1は`DONE`。ProtocolのGroup Branchは`coordination/awop-09-19-ui-review-followup`で、D0が追加した`runner-api/runner-protocol-contract.ts`とTest差分が残るが、Active attemptはない。今回の契約追加はその同じ境界を拡張するため、既存D0のCommand／Result Parserを維持し、変更をclaim／delivery契約とTestに限定する。専用DB・外部接続は不要で、Worker-3がIDLEのため`none`／`protocol`でREADY。

## 目的

Control PlaneのFinalizer commandを認証済みRunner Sessionで取得し、D1 Operation Journalの結果を再送・照合できる配送Request／Response契約を定める。

## Write Scope

- `runner-api/runner-protocol-contract.ts`
- `runner-api/index.ts`
- `tests/runner-protocol-contract.test.ts`

## 対象

- [x] Session ID、Runner ID、Restore Generationを結び付けるFinalizer command claim Request／Responseを追加する
- [x] D0 Finalizer command/resultをRunnerへ渡し、結果をControl Planeへ再送するDelivery Request／Responseを追加する
- [x] 再送時の同一Operation ID／Resultの扱いと、Session交代・Restore Generation不一致の拒否を契約化する
- [x] 既存D0 Protocolに追加し、D0のCommand／Result Identityを弱めない

## 対象外

- Control PlaneのDB Queue／HTTP Route、Runnerの実行Host、Git／GitHub操作
- D0の既存契約変更・削除

## 受け入れ条件

- [x] Claim／Delivery双方に未知Field、未知Version、Session／Runner／Generation／Operation不一致を拒否するParserがある
- [x] Claimで取得したCommandとDeliveryのResultがD0 Parserで同じOperation／Project／Repository／Task／Snapshotへ束縛される
- [x] API Export、Protocol Test、Typecheck、Build、`git diff --check`が通る

## 検証

- [x] Protocolの契約Test、Typecheck、Build
- [x] 重複Result再送、別Session、古いRestore Generationの否定系

## Coordinator Review

- `runner-api/runner-protocol-contract.ts` adds strict claim／delivery parsers and binds the delivery result to the D0 command identity and target. `runner-api/index.ts` already exports the contract; the public-entrypoint test imports it through that export.
- `tests/runner-protocol-contract.test.ts` covers unknown fields／versions, operation and identity mismatch, duplicate delivery response, changed Session, and stale Restore Generation.
- `npm test` passed (54 tests; includes `npm run build`), `npm run typecheck` passed, and `git diff --check` passed in `awop-protocol`.

## 実装メモ

既存Remote CancelのRequest／Response契約とD0 Finalizer Parserを参照する。D0の受入済み差分を保持し、Finalizer配送用途のFieldだけを追加する。
