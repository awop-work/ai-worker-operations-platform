# AWOP-01-06-D1: Shared Correlation ContextとRuntime Validator

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 親チケット：AWOP-01-06
- 対応要件：`requirements/01-overview.md` 3.2〜3.3、`requirements/09-interface-and-artifacts.md` 16.1〜16.4
- 依存：AWOP-01-06-D0、AWOP-01-07、AWOP-01-08

## 目的

D0で固定したCorrelation Contextを共有TypeScript契約とRuntime Validatorへ接続し、後続のWeb、Controller、Runnerが未検証の外部入力や未承認のWire仕様を直接扱わない状態にする。

## 対象

- [x] `requestId`、`taskId`、`executionId`、`operationId`、`sessionId`を区別する共有Context型とRuntime Validatorを作る
- [x] `taskId`、`executionId`、`operationId`は既存の共有ID Parser／Brandを再利用し、同じ検証規則を複製しない
- [x] Contextの未知Field、空値、形式不正、制御文字、ローカル絶対Pathを受入せず、Errorへ入力値を含めない
- [x] Structured Logは共有Validatorまたは安全なLog Projectionを利用し、Transport ContextのValidatorを独自実装しない
- [x] ContextのMessage別必須Field、HTTP／WSS Header名、認証方式、Retry／Backoff、TTLはD0の未決定状態を維持する
- [x] 共有契約の正常系・否定系Unit Testを追加する

## 対象外

- Web／API Endpoint、Controller処理、Runner HTTPS／WSS、Heartbeat、Workflow、Structured Log Sinkの実装
- HTTP／WSSの具体Header、Frame、Envelope Version、認証Wire形式、Retry／Backoff、TTL、B-08値の決定
- Database、Migration、Credential Store、外部Service接続

## 受け入れ条件

- [x] 外部`unknown`入力をRuntime Validatorで検証し、検証済みのContextだけを共有型として返せる
- [x] 異なる識別子を同一文字列として扱わず、既存ID Parser／Brandと一貫した検証結果になる
- [x] 未知Field、形式不正、Path／制御文字を拒否し、Validation ErrorにSecret、Token、入力値、ローカル絶対Pathを含めない
- [x] Structured Logの既存安全条件とWeb／Runner双方の共有型検査を維持し、Validatorの重複実装を残さない
- [x] 未承認のMessage別必須FieldやTransport仕様を既定値へ固定しない

## 検証

- [x] Context ValidatorのUnit Test（正常系、未知Field、欠落／空値、形式不正、Path／制御文字）
- [x] `npm run typecheck:web`
- [x] `npm run typecheck:runner`
- [x] 対象Structured Log／Context Test、Lint、`git diff --check`

## 実装メモ

D0 ADRのContext所有者とTrust Boundaryを正本とし、現時点で必須Fieldが決まっていないMessageへ一律の必須制約を追加しない。共有コードは`awop-typescript`規約に従い、NodeNextで解決できる`.js` specifierとRuntime narrowingを使う。

## Coordinator Review

`w2-awop-01-06-d1-correlation-context-validator` のReport、実差分、Summary、受入条件を確認した。`src/shared/correlation-context.ts`は外部`unknown`をPlain Recordとして検証し、5種類のContext IDを区別し、`taskId`／`executionId`／`operationId`は`src/shared/contracts.ts`の既存Parser／Brandを再利用している。未知Field、空値、制御文字、Path／Credentialらしい値、Proxy検査失敗を安全な固定Errorへ変換し、入力値・Secret・Token・絶対PathをErrorへ含めないことを確認した。`src/shared/structured-logging.ts`は共有Validatorを利用し、既存の伏字・Payload排除・安全なError変換を維持している。Message別必須Field、HTTP／WSS、認証、Retry／Backoff、TTL、B-08値は未決定のまま維持されている。

Coordinator側でも`npm run typecheck:web`、`npm run typecheck:runner`、`npm run build:repository-remaining`、Structured Log 7件、Context 6件＋Structured Log 7件のNodeNext Test、対象Lint、`git diff --check`を再実行して成功した。Context Testは既存の固定Repository Test Buildのinclude外であるため、通常Test Buildへの組込みを別追補Taskへ分離する。D1の受入条件を満たすため正式状態を`DONE`とし、実Web／Controller／Runner伝播が未実装の親AWOP-01-06は`IN_PROGRESS`のまま維持する。

`w2-awop-01-06-d1-test-build-integration` の実差分、Summary、`npm run build:repository-remaining`、Contextを含む通常Unit glob 47件、`git diff --check`を確認し、追補Taskを受入した。`tests/unit/correlation-context.test.ts`は`tsconfig.repository-remaining.json`へ追加され、`package.json`の通常Testが使用する`dist/repository-remaining/tests/unit/*.test.js`経路で継続実行される。D1の共有Validator、Structured Log、Test本文、Package、Test Runnerは変更されていない。
