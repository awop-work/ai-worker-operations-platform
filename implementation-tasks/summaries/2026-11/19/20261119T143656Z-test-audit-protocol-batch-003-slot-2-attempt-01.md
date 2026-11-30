# test-audit-protocol-batch-003 実行Summary

- Task: test-audit-protocol-batch-003
- Worker: slot-2
- Attempt: 99c512d0-d3e2-448e-827d-f5157769ca77
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-19T14:36:56.342Z

## 実行結果

静的監査の結果、2ファイルのテスト宣言は18件、登録されるランタイムケースも18件（各ファイル8件、10件）。主分類はA:18、B:0、C:0、D:0、E:0、F:0、U:0。Aは各テストに保持すべき公開境界の検出が少なくとも1つあるというテスト単位の判定であり、全アサーションが独自・必要という意味ではない。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、package.json、.github/workflows/ci.yml、関連正式Ticket、公開error code定義、main ref: 18宣言・18登録ケース、CI入口、ループ入力を確認。実行・テスト・外部接続なし。

## Findings

- 報告（未検証）: 実行入口: package.json:60-65 の npm test は build、型テスト後、node --test --experimental-strip-types tests/*.test.ts を実行する。.github/workflows/ci.yml:3-7,16-19,38-39 はPRとmainへのpushで該当コマンドを呼ぶ。両対象はglobに含まれ、宣言にskipや実行条件は見当たらない。ただしself-hosted runnerの可用性、過去のCI実行・成功は未確認。実行状態と検出価値は別軸で、未実行・skipでもAになり得るし、実行対象でもDになり得る。Dを裏付ける条件は確認していない。
- 報告（未検証）: baseline: .git/refs/heads/main の値は指定された 81074ac10f0502472cc7f7ffb7597814b71e4a0d と一致。作業ツリー全体の差分や実行時snapshotは確認していない。
- 報告（未検証）: tests/internal-api-contract.test.ts:57「requests and responses round-trip with the shared default version and exact wire form」A: 公開request/response生成、wire往復、requestの完全なJSON順序、型guard、version 1と対応一覧を検証。複数境界を1ケースに束ねる。
- 報告（未検証）: tests/internal-api-contract.test.ts:74「validation reports fixed fields in order before version and payload processing」A: request/responseの各不正field、必須field欠落、余剰field、優先エラー、未対応version時のpayload非処理、limit profile優先、version APIを確認。全順序アサーションが独自であるとは主張しない。
- 報告（未検証）: tests/internal-api-contract.test.ts:115「payload size is measured in UTF-8 JSON bytes at the limit」A: 8 byte上限の前後と日本語のUTF-8 JSON byte数をvalidateとserializeで確認し、不正profileも拒否。設定可能なサイズ上限は implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-01-C0-api-schema-version-error-contract.md:26-34,42-47 に根拠がある。
- 報告（未検証）: tests/internal-api-contract.test.ts:131「serialization measures and sends the same single toJSON result」A: stateful toJSONの初回結果を測定して実際のwireに使うことを確認し、サイズ制限回避を防ぐ。1回という呼出し回数だけでなく送信表現と検証を確認する。該当回帰の記録は implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-01-C0-api-schema-version-error-contract.md:73-74。
- 報告（未検証）: tests/internal-api-contract.test.ts:140「hostile records, proxy traps, and payload exceptions never leak details」A: accessor、失効proxy、get trap、投げられたopaque値を安全な固定エラーへ変換し、secret非露出を確認。Object.freezeのmockを含むが、それだけを根拠とした分類ではない。
- 報告（未検証）: tests/internal-api-contract.test.ts:174「serialization failures are fixed at the operation that failed」A: 3種類の不正JSON、非JSON payload、およびstringify失敗に対する公開エラーを確認。後者の2回目呼出し依存のmockは実装結合が強く、ケース全体の有用性とは分けて見直し候補。
- 報告（未検証）: tests/internal-api-contract.test.ts:191「response coupling validates both envelopes before comparing operation and generation」A: 有効なresponse受理、request/response検証順序、operationIdとrestoreGenerationの不一致拒否を確認。
- 報告（未検証）: tests/internal-api-contract.test.ts:200「public error bodies have exact fixed messages and validate known fields」A: 全公開codeの固定message、error wire往復、field許容一覧、error response、未知code/field・余剰値・秘密風messageの拒否を一括確認。code配列由来の反復であり、登録テスト増加ではない。
- 報告（未検証）: tests/operation-identity.test.ts:34「same operation, payload, and digest are identified as a replay」A: 同一identityとpayloadの再送を非同期validation、isOperationReplay、compareOperationIdentityでreplayと判定。冪等性の基礎契約。
- 報告（未検証）: tests/operation-identity.test.ts:46「same operation with a different claimed digest is rejected」A: 同じoperationの異なる申告digestを拒否し、throw APIの固定messageとplain Error形状を確認。:184のresult APIは同じ公開結果形式ではないため完全な代替とは判定しない。
- 報告（未検証）: tests/operation-identity.test.ts:63「same operation and claimed digest with changed payload is rejected」A: 申告digestが同じでも実payloadが変われば不一致を拒否。:46の申告digest変更とは異なる入力境界。
- 報告（未検証）: tests/operation-identity.test.ts:80「unsupported schema versions and stale or future restore generations are rejected」A: schemaVersion=2、generation=1または3に対してそれぞれunsupported、stale、futureの固定throwを確認。反復は1登録ケース内の3入力。
- 報告（未検証）: tests/operation-identity.test.ts:101「different operation IDs are new operations even with a different digest」A: 異なるoperationIdをnewと返すthrow APIと比較APIを検証。ただし実fixtureのdigestは同一で、テスト名にあるdifferent digestは検証されていない。名称または入力の修正候補であり、ケース全体をDとする証拠ではない。
- 報告（未検証）: tests/operation-identity.test.ts:118「payload mismatch errors do not expose payload or identity values」A: mismatch時に固定throw messageから合成secret、operationId、digestが露出しないことを確認。:63とmismatch結果は重なるが、非開示入力と検出故障が異なる。
- 報告（未検証）: tests/operation-identity.test.ts:140「malformed payload digests are rejected at the operation boundary」A: 不正本文、uppercase hex、不足桁、異なるalgorithm prefixの4入力をoperation境界でINVALID_OPERATION_IDENTITYとして拒否。
- 報告（未検証）: tests/operation-identity.test.ts:162「payload digest uses standard SHA-256 without returning payload values in errors」A: JSON化した文字列の固定SHA-256結果と、BigIntの非JSON化エラーの固定message・非開示を確認。正常・異常の双方を含む。
- 報告（未検証）: tests/operation-identity.test.ts:184「explicit results retain validation order and cannot trust thrown codes」A: 明示result APIのnew/replay、versionとstaleの優先順位、invalid payload、偽装されたthrow codeの無視、digest mismatchを確認。throw APIのテストは戻り値境界が異なる。
- 報告（未検証）: tests/operation-identity.test.ts:195「digest failures return safe explicit codes without trusting thrown values」A: crypto.subtle.digestの失敗注入に対しresult APIがHASH_UNAVAILABLEを返し、digest APIが固定throwを返すことを確認。mockは障害注入手段であり、mock呼出し順の検証ではない。
- 報告（未検証）: 反復パラメータ詳細: tests/internal-api-contract.test.ts:75-94 のfieldsは schemaVersion、operationId、payloadDigest、restoreGeneration、payload、projectId、taskId、executionId、runnerId、commandId、resultId、eventId、artifactId の13項目でrequest/response不正検証、先頭5項目はrequest欠落も確認。:117-128 は許容payload 'aaaaa'、'aaaaaa'、'ああ'; 拒否payload 'aaaaaaa'、'ああa'; 不正profile {}、maxPayloadBytes=0、1.5、および余剰field付きprofile。
- 報告（未検証）: 反復パラメータ詳細: tests/internal-api-contract.test.ts:201-215 のerror codeは INVALID_REQUEST、INVALID_RESPONSE、INVALID_PAYLOAD、INVALID_LIMIT_PROFILE、PAYLOAD_TOO_LARGE、UNSUPPORTED_SCHEMA_VERSION、INVALID_ERROR、SERIALIZATION_FAILED、INTERNAL_ERROR の9種（common/internal-api-contract.ts:45-54）。許容fieldは schemaVersion、operationId、payloadDigest、restoreGeneration、payload、projectId、taskId、executionId、runnerId、commandId、resultId、eventId、artifactId、code、message、field、maxPayloadBytes の17種。
- 報告（未検証）: 反復パラメータ詳細: tests/operation-identity.test.ts:81-87 は(schemaVersion=2, UNSUPPORTED_SCHEMA_VERSION)、(restoreGeneration=1, STALE_RESTORE_GENERATION)、(restoreGeneration=3, FUTURE_RESTORE_GENERATION)。:141-148 は sha256:payload-1、sha256:に大文字Aを64個、sha256:に0を63個、sha512:に0を64個。これらのループはいずれもtest()の内部であり、独立登録やサブテストではない。
- 報告（未検証）: B/E/Fは具体的な同一境界の代替、実境界コスト、互換性を含む到達不能性の証拠がないため付与しない。A判定は調査範囲で確認した固有の検出内容に基づく暫定的な保持推奨であり、全consumerの全テストを網羅して重複不存在を証明したものではない。

## Follow-up

- なし
