# rust-r7-runner-artifact-production-contract 実行Summary

- Task: rust-r7-runner-artifact-production-contract
- Worker: slot-1
- Attempt: e4b945c5-8daa-4a1f-a39b-7e8a8e39d96f
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-24T12:46:53.716Z

## 実行結果

指定範囲で自動 Artifact の送信境界、Control Plane の受領処理、手動共有の抽象境界を確認した。実際の Artifact 要求生成元と手動共有の本番接続先は確認できず、Rust の本番接続経路を完結したものとして特定するには証拠が不足している。

## 変更Path

- なし

## 検証

- 指定されたローカルソースの読み取りと参照検索: 実施。実装、テスト、外部接続は実行していない。

## Findings

- 報告（未検証）: 観測: 要件上、自動 Artifact と手動添付は送信直前に本文と Metadata をスキャンする。手動添付は選択内容のプレビューとユーザー確認が必要で、検出時や検査未完了時は隔離する。必須 Artifact は検査・送信完了まで次工程に渡さない（spec/requirements/09-interface-and-artifacts.md:202、:218）。
- 報告（未検証）: 観測: TypeScript の installed host は登録情報の現在性、credential lifecycle、projectScopeAuthorization、Scanner Queue を使って ArtifactSecretCompositionAdapter を構築し、createRunnerTransportSession に渡す（runner/src/runtime/remote-cancel-production-host.ts:430、:780）。この登録 gate は明示 target と現在の登録を検査するもので、手動共有の確認を表すものではない。
- 報告（未検証）: 観測: 自動送信の公開入口は RunnerTransportSession.sendArtifact。現在 session と credential／scope を認可し、payload を snapshot 化して digest を照合し、scanner composition を通過した同じ frame を送る（runner/src/transport/transport-session.ts:738、runner/src/transport/transport-session-artifact.ts:88）。指定された production runtime 範囲では、この入口を呼び出す実 Artifact 要求の生成元は見つからず、テストには呼び出し例がある。自動送信に手動確認を要求する根拠も確認できない。
- 報告（未検証）: 観測: HTTP channel は現在 session の runnerId、sessionId、restoreGeneration と bearer credential を使い、POST /api/runner/v1/messages に送る。開始前の失敗は not-sent、request 開始後の失敗や応答喪失は unknown と扱う（runner/src/transport/task-transport-http.ts:1059、:1111）。固定 Protocol は version 1 の artifact message に repositoryId と、projectId、taskId、executionId、runnerId、artifactId、operationId、payloadDigest、restoreGeneration を含む envelope を要求する（protocol/schemas/runner/transport.schema.json:276）。
- 報告（未検証）: 観測: Control Plane は bearer を runner/session/generation に結び付け、payload digest を再計算し、scope と Lease を認可してから Artifact ingress を呼ぶ（control-plane/src/app/api/runner/v1/messages/route.ts:34、control-plane/src/control-server/runner-transport/task-transport.ts:1151、:3504）。本番 ingress は task/execution を要求し、添付種別と確認フィールドを拒否し、PASSED、application/json、JSON object 本文を要求する。operationId は Audit ID でもあり、保存済み Artifact と Audit の完全一致は再受理、競合は拒否する（同 task-transport.ts:1406、:1545、:1650）。
- 報告（未検証）: 観測: 固定 OpenAPI と実 route の成功応答は空の HTTP 204 であり、digest を含む receipt や観測 API ではない（protocol/openapi/runner-task.yaml:73、control-plane/src/app/api/runner/v1/messages/route.ts:55）。Control Plane 内部の MATCH 判定は Runner が問い合わせられる observation port ではない。応答喪失後に Sent や DefinitelyNotSent を推定できない。
- 報告（未検証）: 観測: 手動共有入口 ArtifactPreviewShareBoundary は preview、confirm、share を提供し、保存された preview の明示確認後に exact body／metadata の scan receipt と注入 transport を使う（runner/src/artifacts/artifact-preview-share.ts:913）。注入 transport の型には send／share があるが、指定範囲では本番 caller、token、HTTP endpoint または Control Plane ingress への接続を確認できない。自動 messages ingress は手動添付を拒否するため、両者を同じ経路として扱えない。
- 報告（未検証）: 観測: Rust InstalledArtifact は CurrentShare に session、registration、approval、task/execution Lease を要求し、SendPort に transmit／observe を要求するが、指定された Rust transport 内に Artifact 実装は見つからず、当該 composition の参照は自身のテストだけだった（runner/crates/awop-runner/src/runtime/installed_artifact.rs:16、:76、:109、runner/crates/awop-runner/src/artifacts/send.rs:95）。ReceiptHistory はメモリ上で artifactId ごとに identity と送信状態を保持するため、再起動をまたぐ不明な送信結果の保護は確認できない。
- 報告（未検証）: 観測: Rust の payload binding は文字列、数値配列、Uint8Array の JSON 化に相当する数値キー object を扱う。一方、Control Plane の automaticArtifactInput は JSON 受信後の body を string または Uint8Array として受ける（runner/crates/awop-runner/src/artifacts/send.rs:103、control-plane/src/control-server/runner-transport/task-transport.ts:1359）。数値キー object が実 HTTP 境界で受理されると判断できず、既存のテスト用 digest fixture だけでは end-to-end 互換性を証明しない。
- 報告（未検証）: 提案: 自動経路は実際の要求生成元と現行 task/session/Lease authority を特定したうえで、既存の固定 message と HTTP transport に Rust scanner を接続する。204 は当該 request の受理応答としてのみ扱い、digest がサーバーから返されたと表現しない。観測手段がない unknown は未解決のまま保持し、再起動後も無条件再送しない。CurrentShare の approved を手動確認と自動処理の共通の架空 consent として実装しない。
- 報告（未検証）: 提案: 最小の局所検証は固定 Protocol バージョンの synthetic frame、digest と実際の JSON 表現を検証する offline fixture、および Control Plane の現行入力条件との互換確認。追加で scanner 通過、session／generation／Lease 失効、204、開始前失敗、応答喪失、再起動後 unknown、異なる identity／digest の再利用拒否を対象にする。手動経路は実在する確認元と transport が確認できるまで fail closed とする。

## Follow-up

- 自動 Artifact の production request producer と、手動 preview confirmation／transport の installed caller を示す対象ファイル、またはそれらを調査するための追加 read scope が必要。
- 既存契約の空 204 を Rust SendPort の digest 付き Acknowledged にどう安全に対応させるか、また再起動後の unknown を保持する既存 journal と接続できるかを、実装前に確認する必要がある。
