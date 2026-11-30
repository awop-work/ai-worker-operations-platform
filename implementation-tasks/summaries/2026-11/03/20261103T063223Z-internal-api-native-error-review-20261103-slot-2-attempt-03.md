# internal-api-native-error-review-20261103 実行Summary

- Task: internal-api-native-error-review-20261103
- Worker: slot-2
- Attempt: 751a79ce-9f4c-43c1-9fda-2871aaa42c46
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-03T06:32:23.730Z

## 実行結果

Protocol の通常の検証失敗を明示的な結果値で伝え、Control Plane の二つの消費経路を同時に移行する設計を整理した。公開 custom-error API の破壊的変更は承認済みであり、既存の wire response、検証順序、認証・認可の振る舞いは維持する。

## 変更Path

- なし

## 検証

- 指定された Protocol、Control Plane、requirements の関連箇所を読み取り専用で調査: 完了。契約に従い、テスト、ビルド、ネットワーク接続、ファイル変更は実施していない。

## Findings

- 報告（未検証）: 観察: Protocol の common/internal-api-contract.ts は発行済み Error の WeakSet と isInternalApiContractError で code・field を信頼し、toInternalApiErrorPayload はそれ以外を INTERNAL_ERROR にする。parseInternalApiMessage と createInternalApiRequest/createInternalApiResponse は common/contracts.ts の isSharedContractValidationError から field を受け取るため、Internal API 側の guard だけを削除すると安全な field 診断が失われる。
- 報告（未検証）: 提案 1 — shared envelope: common/contracts.ts に実際に Internal API が呼ぶ結果値経路を設ける。validateEnvelope と createEnvelope の検証本体を、成功時 { ok: true, value }、失敗時 { ok: false, field? } を返す共通実装に移し、必須・任意フィールドと branded string/number の検査箇所で固定 ContractField を直接返す。既存 shared 公開関数はその結果から従来の shared 例外を生成する薄い互換ラッパーとし、Internal API は結果本体を直接使う。生成経路では省略 schemaVersion の既定値、任意 ID の順序、payload undefined の拒否を維持する。結果経路は実際の検証本体として利用し、export だけの中間層にしない。共有 guard の他の利用箇所まで削除する必要はない。
- 報告（未検証）: 提案 2 — Internal API: common/internal-api-contract.ts の fail、normalizeInternalApiLimitProfile、serializePayload、assertSerializedPayloadSize、parseInternalApiMessage、create・serialize・deserialize・error・response coupling の連鎖を、成功値または固定 InternalApiErrorCode と任意の固定 InternalApiErrorField を持つ discriminated result に変換する。Control Plane が必要とする request validation と request serialization/deserialization の結果を公開し、他の公開関数は結果 API に移すか、必要な場合のみ built-in Error を投げるラッパーとする。通常失敗の code・field を例外から復元しない。InternalApiContractError、InternalApiValidationError、isInternalApiContractError および既存の例外依存 toInternalApiErrorPayload は承認済みの公開 API 破壊として削除または変更する。unknown 例外は内容を読まず固定 INTERNAL_ERROR に扱う。
- 報告（未検証）: 検証順序: parseInternalApiMessage は limit profile 正規化、envelope の exact data-property 検査、shared envelope の schemaVersion・operationId・payloadDigest・restoreGeneration・payload・任意 ID の順、サポート version、JSON payload と UTF-8 サイズの順を維持する。生成では profile、入力形状、shared create、再検証の順を維持する。deserialize は文字列と JSON parse を先に行う。serialize は構造と version を検証してから payload を一度だけ JSON 化し、その同じ表現をサイズ検査と wire 出力に使う。throwing getter、proxy trap、toJSON、JSON 操作からの例外を分類せず、その操作位置に対応する既存の固定失敗に変換する。例えば payload の JSON 化失敗は INVALID_PAYLOAD/payload、最終 wire JSON 化失敗は SERIALIZATION_FAILED とする。
- 報告（未検証）: 観察と提案 — 認証 middleware: control-plane/src/control-server/api/internal-api-auth.ts の validateAndNormalizeRequest は serializeInternalApiRequest → deserializeInternalApiRequest の順で、両 authorize が失敗を deniedForValidation → toInternalApiErrorPayload に渡す。両結果 API を順番に合成し、通常の失敗だけ固定 code・field から createInternalApiError を作る。予期しない throw は内容を読まず INTERNAL_ERROR とする。検証失敗時は response を付けず、成功後の scope・session・credential 拒否は既存の INVALID_REQUEST と、安全に生成できる場合のみ request の schemaVersion、operationId、payloadDigest、restoreGeneration を使う error response を維持する。Browser は envelope 正規化→scope 入力準備→cookie/session→scope、Runner は envelope 正規化→scope 入力と credential 確認→Runner scope の順を変えない。
- 報告（未検証）: 観察と提案 — 注入経路: control-plane/src/auth/server-production-runtime.ts は指定 validator または Protocol の validateInternalApiRequest を選び、request/request-production-composition.ts と auth/server-bootstrap.ts の両方に渡す。前者は internalApiBoundary.validateRequest を構成し、後者は AuthServerInternalApiRequestValidator と browserBoundary.validateRequest を構成する。src/app/api/projects/[projectId]/requests/route-implementation.ts の handlePost は envelope 経路で validator の例外を一律 requestInvalidResponse に変換してから認証する。これらの型、既定値、両注入箇所、boundary、テスト用注入を結果 API に揃え、失敗結果と予期しない throw をともに既存の requestInvalidResponse にする。診断 code をこの HTTP 応答へ新たに露出しない。通常の空 payload 経路の認証順も維持する。
- 報告（未検証）: 提案 3 — 検証: Protocol の tests/internal-api-contract.test.ts、tests/shared-contracts.test.ts、tests/boundary-entrypoints.test.ts、tests/error-api.types.ts を更新し、各固定 code・field、複数不正時の優先順位、欠落・未知フィールド・accessor・revoked proxy、秘密を含む throw、unsupported version 時に toJSON が未実行、stateful toJSON が一回、UTF-8 境界、request/response coupling、公開 entrypoint と型の破壊を確認する。Control Plane の tests/integration/awop-09-01-auth-scope.test.ts、awop-03-01-request-api/in-memory-api.test.ts、awop-09-01-production-composition/production-composition.test.ts で Browser/Runner の error body・response 有無、認証と scope の未呼出、正規化後 payload、両 composition 注入、route の既存 invalid response と予期しない validator throw を確認する。
- 報告（未検証）: 協調したローカル build path: Protocol と Control Plane の変更を同じ作業セットで用意し、Protocol を先にローカル build／pack した成果物として Control Plane の既存依存解決方法に一時的に接続し、両 repository の型検査と対象テストを実行する。最終 snapshot では Protocol の npm test、npm pack --dry-run、git diff --check と Control Plane 側の対象統合テスト・型検査を行い、固定 commit または release への依存更新は承認済み成果物が用意された段階で行う。実際の依存指定・利用可能コマンドは実装時に各 manifest で確認する。
- 報告（未検証）: 未解決のリスク: 公開 API を利用する配布済み外部 consumer の移行と supported version は、このローカル調査だけでは確認できない。web/src と runner/src/transport の指定範囲では対象 API 名の直接参照は見つからなかったが、間接利用や範囲外の consumer は未確認。requirements/02-project-access.md は session または Runner 認証情報と Project 参加状況を認可根拠とするため、結果値移行で認証や scope の迂回を起こさないことが必要。

## Follow-up

- なし
