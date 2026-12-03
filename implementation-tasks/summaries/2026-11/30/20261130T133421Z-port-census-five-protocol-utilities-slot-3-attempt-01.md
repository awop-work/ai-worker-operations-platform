# port-census-five-protocol-utilities 実行Summary

- Task: port-census-five-protocol-utilities
- Worker: slot-3
- Attempt: 94ea24b4-c727-4858-b2b3-db7f3907d51f
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-30T13:34:21.967Z

## 実行結果

固定版 11c5bc6 の5関数と、529b060 の指定範囲にある Rust の公開ルール・wire adapter を照合した。5関数そのものに対応する Rust 関数名は crates 内で見つからず、近接する構造検査や部分的な業務ルールは確認できた。ただし、実製品の Rust 呼出先は指定された protocol リポジトリの読取範囲だけでは確定できず、入力例の比較実行も行っていない。

## 変更Path

- なし

## 検証

- git rev-parse 11c5bc6 529b060: 両コミットの存在を確認。11c5bc6ea5aac5b6b335536417daa01259e966be、529b0604741e1a0a2aecc2216fad9d601eb772d6。
- git grep -n -i -E 'create.?health.?report|create.?result.?event.?state|parse.?runner.?initial.?analysis.?claim|parse.?runner.?registration.?credential' 529b060 -- crates: 該当名なし。名前の検索だけでは別名の実装や範囲外の consumer 呼出しの不存在を証明できないため、関連する公開ルールと adapter も読んだ。

## Findings

- 報告（未検証）: 共通の判定範囲: 529b060 の crates/awop-protocol/src/lib.rs:1-3 は rules、validation、wire を公開する。wire/mod.rs:5-25 の adapter は JSON 値を schema 検証して保持するもので、原則として TypeScript の生成・意味検証・例外順序を再現する関数ではない。JavaScript の prototype、symbol、accessor、Object.freeze は JSON 値だけを扱う比較では表現できない。
- 報告（未検証）: createHealthReport: 11c5bc6 の common/health.ts:1-16 は型上の service を受け、schemaVersion=1、status='ok' の新しい値を生成する。実行時の service 検証はしない。529b060 の crates/awop-protocol/src/wire/mod.rs:322-326 は HealthReport adapter、wire/dto/common_envelope.rs:132-157 は DTO と service enum を提供するが、生成関数ではない。正常比較候補は 'control-server' と 'local-runner' の各生成結果。境界候補は型を迂回した空文字などで、TS はそのまま返す一方、Rust adapter の受理範囲とは区別する。判定は生成結果とエラー有無の比較であり、adapter が既成の正常値を受理するだけでは生成の等価性を示さない。spec/contract-inventory.md:250-256 は TS の両 consumer import を記録するが、Rust の製品呼出先は示していない。
- 報告（未検証）: createResultEventState: 11c5bc6 の common/result-event-delivery.ts:67-81,190-210 は opaque operationId を検証し、nextSequence=0、acceptedIds=[]、status='active' を生成し、指定時のみ有効な非負 safe integer の expiresAt を含める。不正値は INVALID_RESULT_EVENT に変換する。common/contracts.ts:72-95,212-217 が ID 制約の根拠。529b060 の crates/awop-protocol/src/rules/common.rs:524-561 は既存 state の正規化、同:599-660 は配送検証・記録であり、初期状態生成の公開関数ではない。wire/mod.rs:364-369 の State adapter も生成しない。正常候補は operationId='op' と期限省略または 0、境界は空 ID、expiresAt=-1、9007199254740991、9007199254740992、null。判定は返却値のフィールド省略・既定値と失敗コードを比較し、その後 sequence 0 の配送を受理できるかを確認する。TS の直接 import は spec/contract-inventory.md:282-287 で未観測とされ、Rust 製品呼出先も未確認。
- 報告（未検証）: parseRunnerInitialAnalysisClaimRequest: 11c5bc6 の runner-api/initial-analysis-transport.ts:64-85,212-239 は正確な4フィールド、version 1、runnerId、sessionId、restoreGeneration を検証し、凍結した新しい値を返す。ID と generation の制約は common/contracts.ts:72-81,98-109,152-157,259-274。529b060 の wire/mod.rs:473-477 に ClaimRequest adapter があるが、adapter は schema 検証のみ。rules/runner/mod.rs:1-3,21-24,75-76 の意味パーサーは progress 用で、claim request ではない。正常候補は {version:1,runnerId:'runner-1',sessionId:'session-1',restoreGeneration:0}。境界は sessionId の空文字・空白・512/513 UTF-16 単位、generation の -1・最大 safe integer・その次、追加フィールド。判定は成功時の全値と失敗時の種類・順序を比較する。spec/contract-inventory.md:311-315 は TS consumer の import を示すが、Rust consumer 呼出しは示さない。
- 報告（未検証）: parseRunnerInitialAnalysisClaimResponse: 11c5bc6 の runner-api/initial-analysis-transport.ts:242-296 は EMPTY または CLAIMED を判別し、CLAIMED では command payload の意味検証に加え、scope.operationKey='TASK_EXECUTE' と projectId・repositoryId の payload との一致を確認する。envelope と scope 自体は object であることと参照した値を確認するが、完全な transport envelope の再検証はしない。529b060 の crates/awop-protocol/src/rules/runner/analysis.rs:87-103,125-129,160-167 は payload command の部分的な意味検証であり、claim response や scope の照合処理ではない。wire/mod.rs:480-490 の ClaimResponse は schema adapter。正常候補は {version:1,status:'EMPTY'} と、有効 command と一致 scope を持つ CLAIMED。境界は EMPTY の余分な message、status 不正、command の不正、scope の projectId または repositoryId 不一致、operationKey 不正。判定は TS と候補 Rust 処理の受理・返却値を比較し、特に schema 受理と scope 照合の結果を別々に記録する。CLAIMED の完全な実行用 fixture と Rust の製品呼出先は未確認。
- 報告（未検証）: parseRunnerRegistrationCredentialEnvelope: 11c5bc6 の runner-api/runner-protocol-contract.ts:36-80,82-157 は9フィールドを厳密に検査し、43文字の credential、HTTPS の正規 origin、正規 timestamp、expiresAt > issuedAt、ID と generation を検証する。529b060 の wire/mod.rs:545-551 は RegistrationCredential の schema adapter。rules/runner/pairing.rs:94-108 の origin 関数は HTTP も受け、正規化した origin を返すため、HTTPS かつ入力自体が正規形という登録 parser の条件と同一ではない。正常候補は架空 credential 'A' を43文字、origin '[URL omitted] '2026-01-01T00:00:00.000Z'、expiresAt '2026-01-01T00:00:01.000Z' を持つ9フィールド。境界は credential 42/44文字、http origin、末尾スラッシュ付き origin、同時刻・逆順の期限、非正規 timestamp、余分なフィールド。判定は全フィールドの成功値と各拒否条件を比較し、credential 値をログや外部へ送らない。Rust の製品呼出先は未確認。

## Follow-up

- 実製品 Rust 呼出先またはその不存在を確定するには、対象 consumer の固定コミットと該当ソースを明示した読取範囲が必要。
- 各候補を両実装で実行し、成功値、フィールド省略、失敗種類・順序を比較する検証は未実施。対応する Rust 関数がない箇所は、そのまま等価と判定できない。
