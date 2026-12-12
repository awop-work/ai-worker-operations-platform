# AWOP Protocol Operation Identity Boundary Design

## 1. 目的

`common/operation-identity.ts` の操作リプレイ検証と Result/Event 配信管理を別moduleへ分け、それぞれの変更箇所とテスト範囲を追いやすくする。既存の公開import path、export symbol、wire contract、実行時の挙動は維持する。

## 2. 根拠

- `awop-protocol/AGENTS.md` と `README.md` は、共通識別子・Envelope・operation identityを `common` が所有し、公開境界とlegacy exportの互換性を維持するよう定めている。
- `decisions/0008-decoupled-application-and-repository-boundaries.md` は、共有契約を `awop-protocol` が所有し、Runtime Repositoryへ依存しない境界を定めている。
- 現在の `common/operation-identity.ts` では、操作ID・payload digestによるreplay判定と、Result/Eventのsequence・重複・期限を扱う配送stateが同じmoduleにある。`tests/operation-identity.test.ts` でも対応するケースは別のテスト群になっている。

## 3. 設計目標

- operation identity／replay validationとResult/Event delivery state validationを独立した実装moduleにする。
- 既存の `@awop/protocol/operation-identity` から、両領域のすべての既存public symbolを引き続き利用できるようにする。
- 両領域で共有する `OperationValidationError` とerror codeを1か所で定義し、class identityと `instanceof` の動作を保つ。
- `operation-identity.ts` と `result-event-delivery.ts` のimport graphを循環させない。
- Result/Event関連テストを独立したtest fileへ置き、同じ既存import pathからpublic APIを検証する。

## 4. 配置案

```text
common/
├── operation-identity.ts          # 既存public entrypointとoperation identity実装
├── operation-validation-error.ts  # 共通error code、class、内部factory
└── result-event-delivery.ts       # Result/Event state、validation、recording

tests/
├── operation-identity.test.ts
└── result-event-delivery.test.ts
```

`operation-identity.ts` はResult/Event関連の既存symbolを `result-event-delivery.ts` から再exportする。`OperationValidationError` とerror codeも共有error moduleから再exportし、現行の公開名を保つ。`result-event-delivery.ts` は `operation-validation-error.ts` と `contracts.ts` に依存し、`operation-identity.ts` をimportしない。`common/index.ts`、package root、package exports mapの公開経路は現状のままにする。

## 5. 互換性と維持する動作

- `@awop/protocol/operation-identity`、`@awop/protocol/common`、package rootの現行exportとspecifierを維持する。
- 既存の `OperationValidationError` class identity、error code、error message、aliasを維持する。
- replay判定、schema／restore generation validation、SHA-256 digest、Result/Event sequence／重複／期限判定、state生成・更新の結果を変えない。
- wire field、schema version、Browser／Runner contract version、package version、package export名は変更しない。
- `operation-validation-error.ts` と `result-event-delivery.ts` 用の新しいpackage subpath exportを追加しない。
- Runtime Repository import、依存、build toolを変更しない。

## 6. 対象外

- `internal-api-contract.ts`、Runner transport、remote cancelなど、他のcontract moduleの分割。
- validatorの仕様変更、error code整理、Result/Event stateの意味変更。
- `common`境界の再設計やdirectory hierarchy追加。
- consumer import pathの移行。

## 7. 受入条件

1. operation replay検証とResult/Event配送管理の実装が別moduleにあり、共有error typeは単一定義である。
2. Result/Event実装からoperation identity entrypointへの逆importがなく、module cycleを作らない。
3. 現行public import pathからすべての既存symbolが解決し、error classの `instanceof` が維持される。
4. 既存test caseが両test fileへ整理され、replay／digestとResult/Eventの現行動作を検証する。
5. typecheck、全Protocol test、`npm pack --dry-run`、`git diff --check` が成功する。
6. wire representation、validator結果、schema／contract version、package exportsに差分がない。

## 8. 検証

`awop-protocol/package.json` に従って `npm run typecheck`、`npm test`、`npm pack --dry-run` を実行し、既存の `@awop/protocol/operation-identity` importを通じてResult/Event symbolとerror classを検証する。加えてpackage export targetと `git diff --check` を確認する。
