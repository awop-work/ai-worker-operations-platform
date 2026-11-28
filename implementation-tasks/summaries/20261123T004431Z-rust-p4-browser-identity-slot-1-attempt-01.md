# rust-p4-browser-identity 実行Summary

- Task: rust-p4-browser-identity
- Worker: slot-1
- Attempt: 842537d8-dba0-42bb-8863-3b5a774318cf
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-23T00:44:31.689Z

## 実行結果

Browser 認証、招待、Project 管理、削除確認の一部を固定版 CP・Web と照合して Schema と補足規則を追加した。36 操作を一覧化したが、監査と設定読み取りの完全な Schema、および独立 OpenAPI 文書は未完成のため、受入条件は満たしていない。

## 変更Path

- schemas/browser/auth.schema.json
- schemas/browser/project.schema.json
- schemas/browser/project-removal.schema.json
- spec/rules/browser-identity.md
- conformance/v1/browser-identity.jsonl

## 検証

- git diff --check: 成功。未追跡の成果物は別途、末尾空白を確認した。
- npm run typecheck: 成功。
- node --test --experimental-strip-types tests/project-removal-contract.test.ts: 12 件成功。
- 一時ディレクトリに固定 Protocol ソースをコンパイルし、browser-identity.jsonl を旧 parser と比較: 11 ケースが期待値・期待エラーに一致。入力の非変更も確認した。
- Ajv Draft 2020-12 strict によるローカル Schema コンパイルと構造確認: Browser Schema 3 件と 58 定義をローカル参照でコンパイルし、代表的な構造チェック 22 件が成功。OpenAPI の参照解決は未検証。
- Web の current-user、invite-acceptance、project-settings、project-dashboard API テストを一時ディレクトリでコンパイルして実行: 84 件成功。最初の手動コンパイルは Node 型指定の不足で失敗したが、--types node を指定した再実行は成功した。

## Findings

- 報告（未検証）: Schema ID は [URL omitted] Protocol browser-api/project-removal-contract.ts と project-removal-snapshot.ts、および CP の各 Route と Web の API parser。
- 報告（未検証）: 固定台帳と補助資料は対象を 25 パス・36 操作と示す。公開 operationId と openapi/browser-identity.yaml は未作成であり、最終 OpenAPI の参照解決と全操作の双方照合は未完了。
- 報告（未検証）: CP の Runner 可用性出力は、setup 未完了の ENABLED 状態で SETUP_REQUIRED を返し得るが、Web はその組み合わせを拒否する。CP の Role 操作一覧には TASK_PLAN_REVIEW があり、Web の設定画面側一覧にはない。現行挙動を変更せず差異として記録した。
- 報告（未検証）: Browser が利用する pairing-codes の正本は P3 とし、重複実装していない。固定 Route 一覧と CP API 検索では Backup HTTP 操作を確認できず、保存処理から新しい API を推測しなかった。
- 報告（未検証）: CP の DB・認可・競合テストは所有先を記録したが実行していない。監査イベントの safeMetadata、設定読み取りの Runner CLI 可用性、および全体の互換性 Evidence は未検証。

## Follow-up

- 監査と設定読み取りの Schema を完成させ、独立 OpenAPI 文書に 36 操作・25 パスと operationId を定義し、ステージ入力内の全参照を検証する。
- 完全な検証には、現行 read_scope 外の CP の structured-logging・opaque-identifier・runtime-configuration と Protocol の Runner CLI 可用性契約、またはそれらの承認済み Schema／抜粋を作業範囲に追加する。
- 最終仕様ゲートで共有 catalog・manifest・台帳を更新し、CP／Web の未実行テストと DB・認可・競合 Evidence を確認する。
