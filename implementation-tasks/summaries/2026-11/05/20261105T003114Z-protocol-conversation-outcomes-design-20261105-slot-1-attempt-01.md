# protocol-conversation-outcomes-design-20261105 実行Summary

- Task: protocol-conversation-outcomes-design-20261105
- Worker: slot-1
- Attempt: bad62942-7c3c-4617-8012-7a5c90085bd5
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-05T00:31:14.239Z

## 実行結果

読み取り範囲の現行実装と先行2報告を照合し、text を最初に移行する具体的な設計を作成した。依存タスクの成果物は指定された読込範囲に含まれず、その完了状態と設計との整合は未確認。

## 変更Path

- なし

## 検証

- ソース、既存テスト、要件、先行2報告の読み取り: 完了。指示に従いテストやビルドは実行していない。

## Findings

- 報告（未検証）: 観察: runner-api/runner-conversation-contract.ts:507 と :518 の text・integer は現在、不正値で RunnerConversationContractError を送出する。先行2報告はいずれも条件分離やテスト追加までで、outcome 伝播は未実装と報告している。
- 報告（未検証）: 観察: text の直接 consumer は choices（:660）、通常 payload の REQUEST_MESSAGE、REQUEST_ANSWER、TASK_RESULT、PLAN_REVISION_REQUEST、SPECIFICATION_INTENT_QUESTION／ANSWER（:1113）、approvedTaskPlan の task goal／title（:1270）。choices は payload に、approvedTaskPlan は approval result に合流する。payload は command と result の双方へ到達する。仕様レビュー固有の question／goal は別の runnerSpecificationIntentText であり、text プリミティブの直接 consumer ではない。
- 報告（未検証）: 観察: integer の直接 consumer は仕様レビュー evidence の existingContract.contractVersion と request.requestVersion（:809）、payload の plan revision と baseRevision（:1113）、approvedTaskPlan の requestVersion／contractVersionNumber（:1270）、identity の contractVersionNumber／requestVersion（:1388）。evidence → review → review payload → result payload → result、identity → command／result、approvedTaskPlan → approval result と到達する。command／result は delivery および command matching の公開境界にも到達する。
- 報告（未検証）: 提案: 内部専用に `type ConversationOutcome<T> = { ok: true; value: T } | { ok: false; kind: "conversation-format" }` を置く。既存 `RunnerRequestIntakeDecisionResult` 由来の失敗は別 variant としてそのまま伝播し、両者を統合した内部 result 型を使う。format の由来を区別することで、既存の通常の RunnerConversationContractError と、Task Contract の field／cause を持つ Error を混同しない。公開 validator の失敗形には内部 kind を露出せず、既存の `{ ok: false, code: "INVALID_FORMAT" }` に変換する。
- 報告（未検証）: 第1 batch: runner-api/runner-conversation-contract.ts と tests/runner-protocol-contract.test.ts で text のみを outcome producer にする。choices、通常 payload、approvedTaskPlan の全直接 consumer を同時に変更し、その outcome を command の内部処理、result payload、result 内部処理、command matching、command／result delivery まで明示的に伝える。公開 parser は実際の公開境界でのみ既存 Error に変換し、既存公開 validator は format へ正規化する。integer はこの batch では既存のままとし、部分的な公開 validator、新しい throw-only 中継やファイルを作らない。choices や task 配列は失敗時に直ちに返す走査に変えるが、元の map が行う順序・疎配列／Proxy の観測可能な挙動を再現することが実装条件。
- 報告（未検証）: 第2 batch: 同一ファイルで integer を outcome 化し、identity、通常 payload、approvedTaskPlan、仕様レビュー evidence → review → review payload を一括変更する。第1 batch の command／result／matching／delivery outcome 経路に合流させる。identity は contractVersionNumber を requestVersion より先に検証し、evidence は existingContract の contractVersion を map・comparison より先に、requestVersion を既存の request オブジェクト構築位置で検証する順序を維持する。
- 報告（未検証）: 順序と値: text は文字列、長さ 1〜64,000 UTF-16 code unit、trim 前後一致、指定制御文字を拒否し、改行・タブは既存どおり許容する。choices は最大 1,024、task goal／title は最大 8,192。integer は safe integer、既定下限 0、contractVersionNumber 下限 1、上限 2,147,483,647。各フィールドは元の式の位置で一度だけ読み、成功時のみ次へ進む。特に approvedTaskPlan は goal より前に dependsOnTaskIds と plannedImpact を処理する。
- 報告（未検証）: 例外境界: strict record の getPrototypeOf／ownKeys は既存どおり INVALID_FORMAT 相当だが、getOwnPropertyDescriptor の例外は parser に伝播する。result payload の operation の Reflect.get は既存どおり捕捉する。公開 result validator は現在、予期しない例外も INVALID_FORMAT に変換する一方、公開 parser は既存の捕捉箇所以外では例外を伝播する。delivery の runnerId 捕捉と INVALID_RESTORE_GENERATION の専用 Error、serializer の捕捉も維持する。失敗を一律 catch して outcome にする設計は採らない。
- 報告（未検証）: matching: runner-api/runner-conversation-contract.ts:1670 の command を先、result を次に評価する順序、全 identity の一致、REQUEST_ANSWER の questionId、intake decision の元 context への再検証、approval の decision／digest、SAFE_STOPPED と DUPLICATE の既存条件を維持する。result delivery for command は現状 command と result を再パースしているため、重複検証を除去する際は Proxy の読取回数・順序も変わる。wire 挙動を厳密に維持する今回の範囲では既存呼び出し順を保持し、その整理は別途互換性判断が必要。
- 報告（未検証）: 予定テスト: tests/runner-protocol-contract.test.ts:860 の境界テストと :875 の後続フィールド読取テストを拡張し、1,024／8,192 の境界、下限 1、choices の先頭失敗後の Proxy 読取、approved plan の goal／title と prior plannedImpact、review evidence の二つの integer の順序を確認する。:1264 の descriptor 例外、:1291 の delivery、:1375 の matching、:2288 の INVALID_REFERENCE／INVALID_FIELD および原因を維持し、同じ invalid input について parser・validator・delivery の違いを fake Proxy で確認する。
- 報告（未検証）: 最終段階: Protocol の公開 entrypoint と既存 legacy export を維持し、型検査、対象テスト、最終 snapshot の npm test、npm pack --dry-run、git diff --check を実施する。別タスクで Control Plane の実 consumer を調査し、承認済み固定 Protocol commit／release で型検査と、通常不正値・intake failure・command/result matching の互換性テストを行う。Runner 側も影響を確認する。今回 consumer repository は読込対象外のため、具体的な consumer ファイル名やコマンドは未確認。
- 報告（未検証）: 要件根拠: ai-worker-operations-platform/requirements/04-workflow.md:98 と requirements/12-acceptance-scenarios.md:255 は Request と計画の実行主体および認証・範囲検査を規定する。これは identity と command/result matching の保持を支持するが、内部 outcome 型や例外形式を指定するものではない。実装上の互換性根拠は現行ソースとテストにある。

## Follow-up

- 依存タスク protocol-conversation-delivery-envelope-outcomes-20261105 の成果物と対象 snapshot を提示し、第1 batch の delivery outcome 設計と重複・競合しないことを確認する。
- choices の Array.prototype.map と Proxy／species の観測可能な挙動を outcome 伝播で完全再現できる具体的な実装を、着手時に既存テストへ追加して確定する。
