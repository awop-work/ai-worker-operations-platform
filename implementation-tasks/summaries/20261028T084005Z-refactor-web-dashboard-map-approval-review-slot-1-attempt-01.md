# refactor-web-dashboard-map-approval-review 実行Summary

- Task: refactor-web-dashboard-map-approval-review
- Worker: slot-1
- Attempt: 8d315d10-f0cc-45d0-8e54-da2697d8aa9d
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-10-28T08:40:05.618Z

## 実行結果

指定された Web ソースの SHA-256 は一致した。現行 Control Plane の Dashboard serializer は canonical な Map Change Approval 形式を出力するが、公開・旧版利用者の根拠が不足しているため、alias の削除可否は確定できない。ファイル変更、テスト実行、外部接続は行っていない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/app/project-dashboard/project-dashboard-api.ts: 001544ec82bc55947e5c34ed65b707c635210a4de5261d0feefe6b65b48305b3 と一致。
- 読み取り専用のソース・要件・Ticket・テスト確認: 対象 API の 400–780 行を分割して確認。テストは指示に従い実行していない。

## Findings

- 報告（未検証）: 観察: Web の task 取得は project-dashboard-api.ts:1298–1305 から parseTask を呼び、同:1124–1129 で task の evidence と project/task ID を渡して mapChangeApproval または mapApproval を正規化する。UI の判定・再取得後の stale 検証は project-dashboard-logic.ts:628–743 と project-dashboard.tsx:1248–1313 にある。
- 報告（未検証）: 観察: Control Plane の src/app/api/projects/dashboard-read/route-serialization.ts:286,312–319,341,386 は mapChangeApproval を読み、無効な projection を拒否する。同 route-serialization-map-change-approval.ts:44–220 は status、kind、judgmentType、humanGateId、gateVersion、approver、changeSet、reasons、confirmed evidence、matching、actions、reasonCode、requiresApproval の canonical 形式だけを出力する。matching の値は MATCHED/MISMATCHED/UNCONFIRMED に限定される。これは現行 serializer の証拠であり、過去の wire contract 全体の証明ではない。
- 報告（未検証）: 観察: tests/project-dashboard/api.test.ts:124–155,275–312 は canonical projection、task evidence への ID 参照、完全な confirmed evidence、および不十分な evidence の拒否を扱う。ID 参照の形式は現行 Control Plane serializer の出力とは異なるが、既存テストが支える受け入れ挙動である。
- 報告（未検証）: 提案: Web の project-dashboard-api.ts:680–694 の matching 選択は source.matching → value.matching → value.mapMatch → value.mapConsistency の優先順と、各 field の別々の fallback 順を同時に読む必要がある。正規化の所有者は Web API parser とし、局所的に選択順を明示する整理を検討する。選択時に isRecord でない候補を飛ばすこと、field の nullish fallback、無効値の INVALID_RESPONSE、既存の property 読取順を保つ。単なる ternary の if 化や汎用 framework の追加は不要。複数候補の競合、不正値、null/missing を対象とする既存テストを確認し、足りない場合だけ回帰ケースを追加する。
- 報告（未検証）: 提案: 同:581–611 と 698–759 の changeSet、approval source、humanGate 選択も nested ternary と長い alias chain により優先順位を変更しやすい。選択順を局所的に明示し、project/task scope のエラー優先、schemaVersion、kind、judgmentType、reason/evidence/actions、requiresApproval の検証順を維持する。特に source の awaitingCurrentUser は undefined の場合だけ record に fallback し、null は requiredBoolean で拒否されるため、単純な ?? への置換は同値ではない。これは保守性の改善提案であり、確認済みの動作不具合ではない。
- 報告（未検証）: 未解決: approvalCandidate、approval、mapApproval、mapMatch、mapConsistency、各 field/status alias は現行 serializer に不要だが、指定範囲内の現行 caller 検索だけでは公開契約、旧版サーバー、段階リリース、直接 export 利用者の移行完了を証明できない。削除可能な alias や caller 移行済みとの判断はしない。優先順位・scope・version・権限に関する検証を削らない。
- 報告（未検証）: 要件根拠: requirements/08-maps.md:100–120 は不一致または Node 未確定時の Approval、通常一致時の自動更新、承認者を規定する。正式 Ticket AWOP-08-09 と AWOP-08-09-C0 は Evidence、最新 Map Version と Remote Commit、stale 拒否を扱う。requirements/08-maps.md:225–227 には Phase 1 の Map 同期延期も記載されるため、これらを parser の alias 廃止根拠には使えない。

## Follow-up

- 旧版 Control Plane の応答契約、公開 API の互換方針、直接 parser を利用する旧 caller と移行状況を、承認された追加範囲で確認する。
- 構造整理を実施する場合は、競合する alias の優先順、非 record、undefined と null、不正値、project/task 不一致、confirmed evidence、schemaVersion とエラー順序の回帰を検証する。
