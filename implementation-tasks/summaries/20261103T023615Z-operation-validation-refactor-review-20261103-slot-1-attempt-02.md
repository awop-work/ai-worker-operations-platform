# operation-validation-refactor-review-20261103 実行Summary

- Task: operation-validation-refactor-review-20261103
- Worker: slot-1
- Attempt: 1354cc80-2579-4253-8b49-0644c812ae2e
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-03T02:36:15.097Z

## 実行結果

読み取り専用で Protocol、Runner、Control Plane の主要経路を追跡した。内部の失敗判定を明示的な結果値へ移す案は示せるが、公開 validator の失敗時契約も変わるため、承認済みの「公開エラーコンストラクタの互換性破壊」だけで全条件を満たせるとは確認できない。

## 変更Path

- なし

## 検証

- rg、sed、cat、nl による指定範囲と要件の読み取り: 主要な producer、consumer、公開テストを確認。テスト実行とサービス接続は依頼どおり行っていない。

## Findings

- 報告（未検証）: 【事実】Protocol の common/operation-identity.ts:47 では不正な Envelope と identity を拒否し、同:128 では schema version、restore generation、payload digest の順に検証する。同一 operation ID・同一 digest は replay、同一 ID・異なる digest は mismatch となる。同:172 の JSON 化失敗と SHA-256 利用不能も現在は同じエラーファミリーで返る。コードには payload や ID を含めない設計である。
- 報告（未検証）: 【事実】Protocol の common/result-event-delivery.ts:219 は未信頼の delivery と state を検証し、期限切れ、operation 不一致、重複 ID、sequence 不一致の順に拒否する。同:253 は成功時だけ新しい state を返し、sequence の安全整数上限も拒否する。Runner と Control Plane の src にこの delivery API の呼び出しは見つからず、Control Plane の tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:146 ではテスト用に使われている。
- 報告（未検証）: 【事実】Runner の src/transport/transport-session.ts:346 は session と現在の generation を確認した後に Envelope を検証する。同:373 では unsupported schema を専用 transport error、stale/future generation を generation mismatch、それ以外の validation failure と予期しない throw を INVALID_ENVELOPE に変換する。この境界は inbound と outbound の認可経路で使われる。
- 報告（未検証）: 【事実】Control Plane の src/control-server/request/supervisor/requester-runner-supervisor-dispatch.ts:79 は stale/future を RESULT_STALE、payload mismatch を RESULT_PAYLOAD_MISMATCH、その他と未知の例外を RESULT_INVALID に写像する。同:331 は既存 command の再送を検証し、replay なら以前の command を返して再送を避ける。result-ingress.ts:244 は再認可後、result ID の重複判定より先に generation と digest を検証する。同:251 以降は同じ result ID・operation・digest を REPLAY、それ以外の同一 ID を duplicate とし、保存成功後に受理 index を更新する。これは復旧前 result の再受理と二重適用を防ぐ境界である。
- 報告（未検証）: 【提案】最小の内部移行は、common/operation-identity.ts と common/result-event-delivery.ts に判別可能な成功値／失敗コードを直接返す検証 API を置き、既存の検証順序とコードを保つこと。Runner の transport-session.ts と Control Plane の supervisor dispatch/result-ingress は、その直接返却値だけで分岐し、予期しない throw は従来どおり各境界の汎用拒否へ落とす。外部入力から渡された code 付き object、Error の message、cause で業務判断しない。
- 報告（未検証）: 【提案】computePayloadDigest は多数の Runner・Control Plane の production caller が成功値を直接利用するため、成功時の戻り型を維持し、JSON 化や crypto 失敗は機密値を含まない組み込み Error で失敗させると変更範囲を抑えられる。operation validation 内では必要に応じてその失敗を明示的な INVALID_PAYLOAD／HASH_UNAVAILABLE に変換する設計が必要であり、判別のため Error の message や cause を使わず、内部の digest 処理自体が結果値を返す形にする。既存 caller の catch による拒否・安全停止も維持する。
- 報告（未検証）: 【未解決】現行の公開 API は失敗時に発行済みエラーと code を公開し、tests/operation-identity.test.ts、tests/result-event-delivery.test.ts、tests/error-api.types.ts、tests/boundary-entrypoints.test.ts がその契約を確認する。通常の Error または結果値への変更はコンストラクタの削除だけでなく、validator の失敗時契約と isOperationValidationError の利用も破る。禁止された error factory、独自 error、発行済み registry を使わずにその識別契約を維持する方法は確認できない。成功値を保つ wrapper を残しても失敗時の互換性は残らないため、公開失敗契約の変更範囲と移行条件の確認が必要。
- 報告（未検証）: 【未解決】正式 Ticket と ADR は指定されておらず、要件の正本を対象変更に対して完全には照合できていない。requirements/10-deployment-and-quality.md:134 は復旧時の generation 更新と旧状態失効を要求するが、全 consumer や公開移行条件を確定する根拠には足りない。read scope 外の Web や他の公開 package consumer は調査していない。
- 報告（未検証）: 【必要な検証】Protocol の operation-identity、result-event-delivery、boundary-entrypoints、error-api 型テストで、正常・不正入力、失敗の優先順位、期限境界、重複、順序、上限、digest 失敗、機密値非露出と export を確認する。Runner は transport session の schema／generation／digest／予期しない例外と inbound・outbound の拒否を確認する。Control Plane は supervisor dispatch と result ingress で replay、同一 ID の digest 変更、再認可後の stale result、重複 result、保存失敗と同時受理を確認し、tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts を更新・実行する。最終統合では固定された Protocol 依存で両 consumer の型検査と関連 integration、Protocol の npm test・npm pack --dry-run、各 repository の定める最終チェックを実施する。

## Follow-up

- 対象の正式 Ticket・ADR と公開 API の対応 consumer／supported version を提示し、コンストラクタ以外の公開 validator の失敗時契約変更を許容するか確認する。
