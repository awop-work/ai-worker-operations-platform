# protocol-operation-errors-review-20261103 実行Summary

- Task: protocol-operation-errors-review-20261103
- Worker: slot-1
- Attempt: a6d1bd33-2daa-419b-9823-21d2579b9e1b
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-02T15:18:30.616Z

## 実行結果

Operation validation の主な分類、直接の分類 consumer、公開互換性、移行方針を確認した。HTTP への最終変換と全 digest consumer の失敗時動作は追跡し切れていないため、削除を安全と判定するには追加調査が必要。

## 変更Path

- なし

## 検証

- 指定された read scope 内で rg とファイル読み取りを実施: 実施。テスト、ネットワーク接続、プロセス起動、ファイル変更は契約に従い行っていない。

## Findings

- 報告（未検証）: 観測: common/operation-validation-error.ts は 12 種の code、Error 型、factory と WeakSet に基づく判定関数を定義する。common/operation-identity.ts は不正 identity、未対応 schema、過去・未来の restore generation、payload 不一致、シリアライズ失敗、hash 利用不能を発行する。検証順は envelope、generation、schema、generation 比較、実 payload の digest、previous との比較である。同一 operation ID と digest は replay、同一 ID で異なる digest は不一致となる。
- 報告（未検証）: 観測: common/result-event-delivery.ts は INVALID_RESULT_EVENT、期限切れ、operation 不一致、重複、順序不正を発行し、期限切れ→operation→重複→順序の順で判定する。record は成功時のみ新しい state を返し、sequence 最大値は拒否する。指定された production scope ではこの Result/Event API の直接 consumer は見つからなかった。
- 報告（未検証）: 観測: awop-control-plane/src/control-server/request/supervisor/requester-runner-supervisor-dispatch.ts:79 は過去・未来 generation を RESULT_STALE、payload 不一致を RESULT_PAYLOAD_MISMATCH、その他と未知の例外を RESULT_INVALID に変換する。同ファイル:331 は replay 時に保存済み command を返す。requester-runner-supervisor-result-ingress.ts:244 は replay index より先に generation と digest を検証し、同じ result ID と operation ID・digest の組を replay、それ以外の同一 result ID を duplicate とする。
- 報告（未検証）: 観測: awop-runner/src/transport/transport-session.ts:373 は未対応 schema を UNSUPPORTED_SCHEMA_VERSION、過去・未来 generation を RESTORE_GENERATION_MISMATCH、他の失敗を INVALID_ENVELOPE に変換し、承認前に拒否する。指定 scope の検索では OperationValidationError の code を直接分類する production consumer はこの Runner と上記 Control Plane mapper だった。
- 報告（未検証）: 観測: digest API の consumer は広い。例として awop-control-plane/src/control-server/runner-transport/task-transport.ts:714,962,1133 は hash 失敗や不一致をそれぞれ null、unavailable、invalid と扱い、awop-runner/src/execution/runner-task-ingress-parsing.ts:632 は失敗と不一致を invalidMessage にする。runner-api/initial-impact-supervisor-proposal.ts:47 は canonical input の digest を返し、Control Plane と Runner の initial-analysis consumer に伝播する。その他の直接利用は Control Plane の runner、task-assignment、analysis、persistence、workflow と Runner の execution、finalizer、initial-analysis、runtime、transport、analysis に存在する。戻り値変更時はそれぞれの catch・伝播・比較を個別に移行する必要がある。
- 報告（未検証）: 観測: common/operation-identity.ts:17 は OperationValidationError、OperationIdentityValidationError、isOperationValidationError、OperationValidationErrorCode と Result/Event API を再 export する。common/index.ts はこれを export する。tests/boundary-entrypoints.test.ts:64 は package root、@awop/protocol/common、legacy @awop/protocol/operation-identity の factory alias と判定関数の同一性を確認し、tests/error-api.types.ts は型・値の互換性を確認する。tests/result-event-delivery.test.ts:174 は legacy facade と実装の関数同一性を確認する。これらの export や関数の戻り値を削除・変更すると公開 API の互換性に影響する。
- 報告（未検証）: 観測: requirements/04-workflow.md:176-180 は手動 Finalizer に操作 ID、再送規則、検証結果不一致時の安全停止を要求する。この文書だけでは今回の各 error code や HTTP status の具体的対応は確定できない。
- 報告（未検証）: 提案: operation identity、digest、Result/Event の各公開検証に成功値と限定された失敗 code を持つ discriminated union を導入し、内部の失敗を明示的に伝播する。consumer は code を exhaustive に変換し、未知の例外は従来の fail-closed 経路に残す。例外メッセージの照合、custom error factory、error issuance registry は使用しない。replay 前の digest・generation 検証、Result/Event の判定順、state 非変更、失敗値に payload・ID・digest を含めない性質を維持する。
- 報告（未検証）: 提案: 公開 entrypoint と legacy facade を移行契約が確認できるまで維持し、新旧 consumer の対応、固定 Protocol version、互換期間を明示する。factory や既存の throw 契約を直ちに削除できるとは判断しない。forwarding-only file の削除も公開 subpath と同一性の契約確認後に限定する。
- 報告（未検証）: 必要な検証: Protocol の tests/operation-identity.test.ts、tests/result-event-delivery.test.ts、tests/boundary-entrypoints.test.ts、tests/error-api.types.ts を更新し、分類、優先順位、失敗時の情報非開示、replay、公開 export を検証する。変更後は Protocol の npm run typecheck、対象テスト、最終 snapshot の npm test、npm pack --dry-run、git diff --check、および変更する Control Plane・Runner の型検査と該当テストを実施する。consumer 側テストの正確なファイル名とコマンドは指定 read scope 外のため未確認。

## Follow-up

- Control Plane の HTTP status 変換と request-plan-control.ts の後続経路、および全 digest consumer の catch・伝播を読み切り、task admission、conflict、HTTP outcome の完全な対応表を作成する。
- 正式 Ticket・ADR、package exports と consumer 側テスト・package scripts は今回の指定 read scope に含まれない。互換性と移行条件、正確な consumer テストを確定するため、必要な対象を read scope に追加する。
