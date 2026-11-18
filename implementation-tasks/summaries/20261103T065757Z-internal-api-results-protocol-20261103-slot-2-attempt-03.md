# internal-api-results-protocol-20261103 実行Summary

- Task: internal-api-results-protocol-20261103
- Worker: slot-2
- Attempt: 1e8c6f7f-d320-405b-81d8-1a66bb90ac20
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-03T06:57:57.031Z

## 実行結果

Internal API の例外識別を明示的な結果値に置き換え、共有 Envelope の検証を一本化した。wire 出力、検証順序、サイズ制限、response の対応付けを対象テストで確認した。Control Plane は別途移行が必要。

## 変更Path

- common/contracts.ts
- common/internal-api-contract.ts
- tests/internal-api-contract.test.ts
- tests/shared-contracts.test.ts
- tests/boundary-entrypoints.test.ts
- tests/error-api.types.ts

## 検証

- npm run typecheck: 成功。最終変更後も npm test 内の build と公開宣言の型検査が成功。
- npm test: 成功。最終スナップショットで 225 件成功、失敗・skip なし。
- npm pack --dry-run: 成功。72 ファイルを確認。公開 entrypoint と生成された宣言を含む。
- git diff --check: 成功。

## Findings

- 報告（未検証）: 結果型: InternalApiFailure = Readonly<{ ok: false; code: InternalApiErrorCode; field?: InternalApiErrorField }>、InternalApiResult<T> = Readonly<{ ok: true; value: T }> | InternalApiFailure。
- 報告（未検証）: Control Plane の要求検証: validateInternalApiRequest<TPayload = unknown>(value: unknown, limitProfile: InternalApiLimitProfile): InternalApiResult<InternalApiRequest<TPayload>>。
- 報告（未検証）: Control Plane の正規化: serializeInternalApiRequest<TPayload>(value: unknown, limitProfile: InternalApiLimitProfile): InternalApiResult<string>、deserializeInternalApiRequest<TPayload = unknown>(value: unknown, limitProfile: InternalApiLimitProfile): InternalApiResult<InternalApiRequest<TPayload>>。
- 報告（未検証）: 要求生成: createInternalApiRequest<TPayload>(input: CreateEnvelopeInput<TPayload>, limitProfile: InternalApiLimitProfile): InternalApiResult<InternalApiRequest<TPayload>>。
- 報告（未検証）: 応答: validateInternalApiResponse<TPayload = unknown>(value: unknown, limitProfile: InternalApiLimitProfile): InternalApiResult<InternalApiResponse<TPayload>>、createInternalApiResponse<TPayload>(input: CreateEnvelopeInput<TPayload>, limitProfile: InternalApiLimitProfile): InternalApiResult<InternalApiResponse<TPayload>>。
- 報告（未検証）: 応答の JSON 変換: serializeInternalApiResponse<TPayload>(value: unknown, limitProfile: InternalApiLimitProfile): InternalApiResult<string>、deserializeInternalApiResponse<TPayload = unknown>(value: unknown, limitProfile: InternalApiLimitProfile): InternalApiResult<InternalApiResponse<TPayload>>。
- 報告（未検証）: 安全なエラー本文: createInternalApiError(code: unknown, field?: unknown): InternalApiResult<InternalApiErrorPayload>、validateInternalApiError(value: unknown): InternalApiResult<InternalApiErrorPayload>、serializeInternalApiError(value: unknown): InternalApiResult<string>、deserializeInternalApiError(value: unknown): InternalApiResult<InternalApiErrorPayload>。失敗結果の code と field から本文を作る場合も、結果を確認して value を取り出す。
- 報告（未検証）: エラー応答: createInternalApiErrorResponse(input: CreateEnvelopeInput<InternalApiErrorPayload>, limitProfile: InternalApiLimitProfile): InternalApiResult<InternalApiErrorResponse>、validateInternalApiErrorResponse(value: unknown, limitProfile: InternalApiLimitProfile): InternalApiResult<InternalApiErrorResponse>。
- 報告（未検証）: 対応付け: validateInternalApiResponseForRequest<TRequestPayload, TResponsePayload>(request: unknown, response: unknown, limitProfile: InternalApiLimitProfile): InternalApiResult<InternalApiResponse<TResponsePayload>>。validateInternalApiResponseAgainstRequest は同関数の別名。
- 報告（未検証）: version 検証: validateInternalApiSchemaVersion(value: unknown): InternalApiResult<SchemaVersion>。parseInternalApiRequest、parseInternalApiResponse、parseInternalApiError は各 validate 関数の別名。既存の isInternalApiRequest、isInternalApiResponse、isInternalApiError と isSupportedInternalApiSchemaVersion は boolean 型 guard。
- 報告（未検証）: toInternalApiErrorPayload(_error: unknown): InternalApiErrorPayload は渡された値を読まず、常に固定 INTERNAL_ERROR 本文を返す。既知の検証失敗は結果値の code・field を使用する。
- 報告（未検証）: 共有 API: validateEnvelopeResult<TPayload = unknown>(value: unknown): EnvelopeValidationResult<TPayload>、createEnvelopeResult<TPayload>(input: CreateEnvelopeInput<TPayload>): EnvelopeValidationResult<TPayload>。既存の共有例外 API は維持した。
- 報告（未検証）: Internal API は root、browser-api、runner-api、internal-api-contract の各 entrypoint から公開。共有結果 API は root、common、contracts から公開。InternalApiContractError、InternalApiValidationError、isInternalApiContractError および InternalApiContractErrorCode は削除した。
- 報告（未検証）: 変更後の SHA-256: common/contracts.ts 2b1eed484b787fa25b7fd1ad7a0db7c66d7c8d773e2cae91d86fc9046fe17fa4; common/internal-api-contract.ts 5b26dd6c7ce33e91d50c0a53362291a7b80e7510b6bd81dbe9e11ce480ad9336。
- 報告（未検証）: 変更後の SHA-256: tests/internal-api-contract.test.ts 2c0add40b0a77b7fe5e00fc3f96626e440124c72e2bda73783570c42b7e85bd9; tests/shared-contracts.test.ts 515ed5b4b670bbede7ced4cae5de21302f33a2bab38a215a45e7ddad4f3704b4; tests/boundary-entrypoints.test.ts 63503db9c8eac6881150abb6ff9229089f76d10c8a8262ad16f067af2f4012d5; tests/error-api.types.ts 959707d10fbb231c3ea5ec9d5a7a9437689d33411abfd67b4c25cade395a7b96。
- 報告（未検証）: 生成された移行用成果物の SHA-256: dist/common/internal-api-contract.d.ts 554198382d0a04a2e954b1322fae2f66a7d9b89ffd1a9e2f73b40342b396e505; dist/common/internal-api-contract.js 8fa2883ee11ac22359be05b8d395436a8589c122a7a2401728739911556acd74。
- 報告（未検証）: 配置と不要コードを確認した。common/contracts.ts は 610 行から 562 行、common/internal-api-contract.ts は 815 行から 550 行となった。両者は既存の契約境界内で一緒に変更されるため分割せず、旧 Internal API Error 発行・識別経路と重複する共有検証を除去した。
- 報告（未検証）: wire schema、Browser API、Runner API の version は 1 のまま。package.json は既存の 0.1.0 のままで、この破壊的な公開 API 変更を含む配布版や supported package version は未決定。
- 報告（未検証）: Control Plane の認証・validator 注入経路は読み取りのみで、移行・型検査・統合テストは実施していない。配布済みを含む範囲外の外部 consumer も未確認。
- 報告（未検証）: README.md:75 は削除された isInternalApiContractError を引き続き記載しており、pack に含まれる。指定された書き込み範囲外のため変更していない。

## Follow-up

- Control Plane の認証経路と production validator 注入を結果値 API に移行し、認証順序と既存の拒否応答を統合テストで確認する。
- 公開 README の廃止済み Error guard の記述を、許可された範囲で更新する。
- 外部 consumer の移行状況と supported package version を確認し、承認された固定 commit または release を選定する。
