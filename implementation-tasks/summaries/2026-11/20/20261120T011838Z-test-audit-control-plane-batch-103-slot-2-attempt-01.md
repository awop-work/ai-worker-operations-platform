# test-audit-control-plane-batch-103 実行Summary

- Task: test-audit-control-plane-batch-103
- Worker: slot-2
- Attempt: ae282fe2-8bfc-4aca-a571-77ecde01ef4c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:18:38.454Z

## 実行結果

静的調査の結果、対象はテスト宣言12件、通常登録されるNode testケースも12件。分類はA 9、C 1、U 2、B/D/E/F 0。ループ内の検査は独立した登録ケースではない。テスト実行やファイル変更はしていない。

## 変更Path

- なし

## 検証

- 静的参照のみ: 対象test、package.json、CI workflow、test runner、database gate filter、tsconfig、関連runtimeとrequirements: 実行禁止のためテスト・CI・Gitコマンドは未実行。静的な到達性と各assertを確認した。

## Findings

- 報告（未検証）: 共通根拠: requirements/06-task-assignment.md:33-45 は受領条件の再確認、競合、二重受領防止、原子的拒否を要求する。以下のAは指定された入力・故障に対する独立した検出価値に基づくが、全リポジトリでの数学的な唯一性の証明ではない。B/Eとするための同一境界・結果・故障を持つ具体的代替は確認できなかった。
- 報告（未検証）: tests/unit/awop-06-02-claim-reservation-transaction.test.ts:106 — A: 'receipt ranges treat a file and its child path as overlapping'。srcと子パスの重複=trueを検査し、親子範囲を別物と誤判定する競合漏れを検出する。
- 報告（未検証）: tests/unit/awop-06-02-claim-reservation-transaction.test.ts:116 — A: 'receipt ranges keep unrelated repositories out of this boundary'。実際に渡しているのは同じsrc内のa.tsとb.tsで、異なるrepository IDは渡していない。無関係なパスの重複=falseを検査するが、名前に反してリポジトリ間の分離は証明しない。
- 報告（未検証）: tests/unit/awop-06-02-claim-reservation-transaction.test.ts:126 — A: 'unstructured ranges fail closed'。未知のオブジェクトと有効パスを比較しtrueを要求し、解釈不能な範囲を非競合と扱う故障を検出する。
- 報告（未検証）: tests/unit/awop-06-02-claim-reservation-transaction.test.ts:130 — A: 'partially structured ranges fail closed'。有効要素と未知要素を混在させ、別パスとの比較がtrueになることを確認する。不正要素だけが無視される故障を検出する。
- 報告（未検証）: tests/unit/awop-06-02-claim-reservation-transaction.test.ts:140 — A: 'path traversal that escapes the repository fails closed'。../../outsideを含む範囲がtrueになることを確認し、範囲外へのトラバーサルを安全な非競合として扱う故障を検出する。
- 報告（未検証）: tests/unit/awop-06-02-claim-reservation-transaction.test.ts:147 — U: 'invalid transaction input exposes only a stable field'。直接エラーファクトリに定数とtaskIdを渡しcodeとメッセージ内のtaskIdを検査する。実際の不正入力経路も余分な情報を公開しないことも検査せず、公開契約としての独自価値は未確認。
- 報告（未検証）: tests/unit/awop-06-02-claim-reservation-transaction.test.ts:153 — C: 'receipt failures issue fresh native errors with stable own metadata'。単一登録内でclaim、admission、cancel-terminal、waiting-releaseの4 factoryを順に検査する。新規Error、prototype、own keyの順序、property descriptor、stackおよびtype guardの真正性と偽造拒否を検査する。大半は内部表現に密着するためCを主分類とするが、guardの偽造拒否やstable codeは意味のある境界となり得るため、一括削除を推奨する判断ではない。
- 報告（未検証）: tests/unit/awop-06-02-claim-reservation-transaction.test.ts:203 — U: 'reads authoritative eligibility only after the receipt boundary locks'。mock transaction開始、queryイベント群、eligibility一回、Serializable、最終INELIGIBLEを検査する。ただしSQL内容や実DBロックは検査せず、queryがゼロでもeveryが真になるため、テスト名が主張するロック取得の保証は立証されない。価値は認められるがA/Cの境界は要確認。
- 報告（未検証）: tests/unit/awop-06-02-claim-reservation-transaction.test.ts:241 — A: 'standalone preflight conflicts retry and refresh preflight before a fresh transaction'。最初のpreflightでP2034、最初のtransactionで40001を注入し、最終INELIGIBLE、read 3回、transaction 2回を確認。競合からの再試行・preflight再取得の回復挙動を検出する。
- 報告（未検証）: tests/unit/awop-06-02-claim-reservation-transaction.test.ts:263 — A: 'caller-owned preflight and lock conflicts propagate on the first attempt'。単一登録内のfailPreflight=true/false両方でP2034の同一オブジェクト伝播、read回数1/2、savepoint回数0/1を確認。外側transaction所有時の誤った独立再試行を検出する。
- 報告（未検証）: tests/unit/awop-06-02-claim-reservation-transaction.test.ts:286 — A: 'Contract fence propagates database conflicts and maps other read failures'。単一登録内で{code: '40001'}とError('read failed')を検査し、前者をそのまま伝播、後者をCLAIM_RESERVATION_PERSISTENCE_ERRORへ変換する。競合の再試行可能性と通常DB障害の扱いを区別する。
- 報告（未検証）: tests/unit/awop-06-02-claim-reservation-transaction.test.ts:300 — A: 'transaction-bound savepoints fail closed before or after callback writes'。単一登録内でmissing、SAVEPOINT、ROLLBACK、RELEASEの4障害を検査し、isSavepointFailureとcallback実行回数0/0/1/1を確認する。src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-runtime.ts:109-158 の外側transaction内savepoint境界に対応。ただし実DB rollbackや永続データの原子性はこのmockでは証明しない。
- 報告（未検証）: 展開数: 12のtest呼び出しは全てトップレベルで、登録時にテストを生成するループはない。内部ループのパラメータは: :153 のfactory 4種、:263 のtrue/false、:286 の40001/通常Error、:300 のmissing/SAVEPOINT/ROLLBACK/RELEASE。各内部反復は独立登録ではなく先行assert失敗時には後続が実行されない。
- 報告（未検証）: CI到達性: .github/workflows/ci.yml:3-5,33-39 のPR・手動checkはRUN_DATABASE_INTEGRATION=0でnpm run checkを呼ぶ。package.json:43-45,51-53、tsconfig.control-plane-tests.json:69、scripts/quality/run-compiled-tests.ts:44-60,81-85,98-125 により対象unitはコンパイル・収集対象。scripts/quality/database-gate-test-paths.ts:11-13,126-152 の除外はintegrationパスに限定され、対象unitを除外しない。実際のCI成功は未確認。実行条件と価値は別軸であり、CI対象でもC/Uとなり得る。Dを示すskip条件は対象ファイルにない。
- 報告（未検証）: 基準commit 926772ffe2e8b13644de942190671860012db6c7 は依頼により提示された値。今回Git履歴・作業ツリーの現状態を検証できていないため、現HEADが一致するとは断定しない。

## Follow-up

- なし
