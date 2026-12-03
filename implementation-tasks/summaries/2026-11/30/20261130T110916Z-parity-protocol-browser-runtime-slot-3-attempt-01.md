# parity-protocol-browser-runtime 実行Summary

- Task: parity-protocol-browser-runtime
- Worker: slot-3
- Attempt: c0ed603e-b8a5-42a6-88e2-544878b783d0
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-30T11:09:16.804Z

## 実行結果

静的比較では、529b060 の Rust 公開 API に旧 JavaScript の一部の便利関数と同じ振る舞いが見当たらないことを確認した。一方、旧 JavaScript の公開経路は維持されている。Rust 側でそれらを維持対象とする正式要件は、提示された範囲から確認できなかった。

## 変更Path

- なし

## 検証

- git diff --stat 11c5bc6 529b060 -- common browser-api runner-api: common と browser-api に差分なし。runner-api は index と task-lease-check の追加のみ。静的調査のみで、テストや実装は実行していない。
- git grep および git show による指定コミットの公開関数・実装の比較: 指定されたローカル読み取り範囲を調査。外部サービスには接続していない。

## Findings

- 報告（未検証）: 観察: 旧 isOperationReplay は、有効な同一 operationId で payloadDigest が異なる場合に false を返す（11c5bc6:common/operation-identity.ts:54）。Rust の compare_operation_identity は同じ入力に OPERATION_PAYLOAD_MISMATCH を返すため、そのままでは代替にならない（529b060:crates/awop-protocol/src/rules/common.rs:406）。Rust 公開ソース内に is_operation_replay 相当の公開関数は見つからなかった。これは Rust API 上の具体的な振る舞いの差であり、旧 JS 関数の削除ではない。
- 報告（未検証）: 観察: 旧 createEnvelope は schemaVersion 省略時に共有バージョンを補い、検証済み envelope を返す（11c5bc6:common/contracts.ts:421、同:470）。Rust の validate_envelope は schemaVersion を必須とする（529b060:crates/awop-protocol/src/rules/common.rs:55）。同等の公開 create_envelope は Rust ソース内に見つからず、単に validate_envelope を呼ぶだけでは省略時の振る舞いを再現できない。
- 報告（未検証）: 観察: createResultEventState は初期 sequence 0、空の acceptedIds、active 状態を作る（11c5bc6:common/result-event-delivery.ts:190）。Rust は明示的な時刻を受け取る delivery の検証と記録を公開し、state の一部省略値を内部で補うが、同名の初期状態作成関数は見つからなかった（529b060:crates/awop-protocol/src/rules/common.rs:534、同:600、同:638）。旧 JS の validateResultEvent と acceptResultEvent はそれぞれ既存関数の別名であり、独立した追加ロジックではない（11c5bc6:common/result-event-delivery.ts:274）。
- 報告（未検証）: 観察: Browser の確認 snapshot の parse、create、snapshot から削除 request を作る処理は Rust に対応関数がある（11c5bc6:browser-api/project-removal-snapshot.ts:194、529b060:crates/awop-protocol/src/rules/browser/mod.rs:231、同:266、同:283）。これらの名前の違いだけを欠落とは判定しない。
- 報告（未検証）: 観察: 529b060 の package.json は common、browser-api、runner-api の JS entrypoint を引き続き公開し、wire を追加している（529b060:package.json:15、同:19、同:23、同:27）。旧 common と browser-api のソースにコミット間差分はない。新しい wire entrypoint の runtime export は validatorsBySchema で、BrowserApi 等は型のみであり、既存 facade が意味上の規則を担うと明記されている（529b060:bindings/typescript/src/index.ts:1）。Web の別リポジトリは指定 read_scope に含まれないため、その実際の import や runtime 利用は未確認。
- 報告（未検証）: 提案: Rust parity が正式な受入条件なら、isOperationReplay の digest 不一致時の false と createEnvelope の省略時既定値を独立した受入例として確認する。createResultEventState の公開 wrapper が必要かも同じ契約判断で決める。
- 報告（未検証）: 未解決: 提供された task contract は比較を求めているが、各旧便利関数を Rust 公開 API に必ず移植するという正式要件または consumer 移行条件の該当箇所は示されていない。そのため、確認した Rust の差を仕様違反として断定しない。

## Follow-up

- Rust 側の維持対象を確定する正式 Ticket または契約の該当箇所を提示する。
- Web consumer の実際の runtime import まで検証する場合は、対象ファイルを read_scope に追加する。
