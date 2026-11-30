# test-audit-protocol-batch-011 実行Summary

- Task: test-audit-protocol-batch-011
- Worker: slot-2
- Attempt: 31b93d22-c718-4189-993e-069876c08b7f
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-19T15:01:58.662Z

## 実行結果

静的監査: 宣言11件、実行時登録11件。主分類は A=11、B=0、C=0、D=0、E=0、F=0、U=0。ループはすべてテスト本体内の入力反復であり、追加のテスト登録ではない。個々のassertionには重複があるが、テスト単位では固有の契約検出を含む。テスト実行は禁止されているため実行結果ではない。

## 変更Path

- なし

## 検証

- 静的調査: 対象2ファイル、package.json、.github/workflows/ci.yml、関連 runner-api 実装、requirements/03-request-contract.md および関連テストの読取: 11個の test() 宣言を確認。各ループは callback 内で、動的な test() 登録はない。テスト・コマンド実行なし。

## Findings

- 報告（未検証）: 基準・実行: package.json:60-65 の npm test は build と型検査に続き tests/*.test.ts を node --test で実行し、.github/workflows/ci.yml:3-7,38-39 は PR と main push で npm test を実行する。両対象は glob に含まれ、skip や条件付き登録はない。ただし runner の可用性や先行手順の成否、実際の CI 成功は未確認。実行状態と価値分類は別軸で重なり得る。D と判断できる実行条件は見つからなかった。提示された基準 commit は 81074ac10f0502472cc7f7ffb7597814b71e4a0d。現在の HEAD は検証できず、後続変更の有無は断定しない。
- 報告（未検証）: tests/task-contract-schema.test.ts:16 — A — multiline prose と Next 形式の path を受理し、末尾 slash、wildcard、改行、環境ファイル、encoded traversal、親 traversal、環境変数 path、改行入り ID、危険な制御文字を拒否する。requirements/03-request-contract.md:175 の区別に対応。許容 path は src/app/[projectId]/page.tsx、src/app/(auth)/@modal/{literal}/page.tsx；拒否 path は src/、src/*、src/?、src\n/file.ts、src/.env、src/%2e%2e/file.ts、../src、src/$HOME。tests/repository-scope-assessment.test.ts:220 は共通 path parser の一部を検査するが Task Contract の prose・ID・scope の全境界は代替しない。
- 報告（未検証）: tests/task-contract-schema.test.ts:29 — A — 有効な closed schema の値保持、入力と異なる参照、最上位と scope 要素の freeze を検証。tests/repository-scope-assessment.test.ts:73-79 は intake 経由で別の assessment 配列を検査するため、この入力と観測結果の完全な代替ではない。
- 報告（未検証）: tests/task-contract-schema.test.ts:37 — A — 12 必須フィールドそれぞれの欠落で MISSING_FIELD と正しい field、未知フィールドで INVALID_FIELD、親子 scope の衝突で SCOPE_CONFLICT/scope を検証。反復対象は runner-api/task-contract-schema.ts:12-25 の goal、acceptanceCriteria、projectId、repositoryIds、scope、forbiddenScope、constraints、nonGoals、validationRequirements、knownRisks、humanGateConditions、evidenceRefs。:48 の同一 scope の結果検証とは親子 path が異なり完全重複ではない。
- 報告（未検証）: tests/task-contract-schema.test.ts:48 — A — 空 goal と同一 allowed/forbidden scope の2入力について、構造化 failure と throwing parser の Error、cause 非保持、field を含む message を検証。:37 は同じ SCOPE_CONFLICT の一部を観測するが throwing parser や空 goal は代替しない。
- 報告（未検証）: tests/task-contract-schema.test.ts:65 — A — Object.freeze に例外を注入し、公開 validator が予期しない内部例外を INVALID_CONTRACT に変換することを検証。runner-api/task-contract-schema.ts:655-660 の安全な例外境界であり、mock は内部呼出順ではなく異常経路の誘発に使用する。
- 報告（未検証）: tests/task-decision-answer.test.ts:88 — A — 通知と回答の binding、提示外 choice・異なる notification ID の拒否、選択値と世代、凍結、request serialize/parse round-trip を検証。:118 に提示外 choice の部分重複はあるが notification ID 不一致や round-trip を代替しない。
- 報告（未検証）: tests/task-decision-answer.test.ts:118 — A — clients CODEX、CLAUDE_CODE × decision kinds USER_PERMISSION、WORKFLOW_CHOICE、SCOPE_CLARIFICATION の6組で通知照合、返却 client/kind、結果の client、提示外 choice 拒否を検証。さらに client=OTHER と decisionKind=OTHER の2入力について固定エラーを検証。6組はいずれも同じ1登録内の反復である。
- 報告（未検証）: tests/task-decision-answer.test.ts:137 — A — request の未知フィールド、version=2、改行入り selectedChoice、restoreGeneration=-1 をそれぞれ拒否。runner-api/task-decision-answer.ts:259-275 の wire 入力境界に対応。
- 報告（未検証）: tests/task-decision-answer.test.ts:164 — A — ACCEPTED、DUPLICATE、REJECTED/SESSION_STALE の結果形式、accepted の resume ID と request 対応、serialized status、WAITING に resume ID がある場合と世代不一致を検証。:230 は世代不一致の部分を重複するが status や resume 形式を代替しない。これらは wire contract の検査であり Control Plane の実際の状態遷移や stale 判定を検証するものではない。
- 報告（未検証）: tests/task-decision-answer.test.ts:204 — A — 同じ operation と完全一致で replay、異なる operation で new、同じ operation で choice または decisionKind が違えば拒否、新 operation なら session と choice が違っても new。runner-api/task-decision-answer.ts:451-467 の比較契約に対応し、永続的な冪等処理そのものの証明ではない。
- 報告（未検証）: tests/task-decision-answer.test.ts:230 — A — 結果と request の相関、および同一 operation replay での各 binding 不一致を固定 Error で拒否。反復対象11件は decisionOperationId、notificationId、userId、projectId、taskId、executionId、runnerId、runnerBindingId、sessionId、restoreGeneration、client；さらに結果 operationId 不一致を別途拒否する。:164 の restoreGeneration と重複するが、他10項目と replay の不一致検査は代替しない。

## Follow-up

- なし
