# test-audit-control-plane-batch-020 実行Summary

- Task: test-audit-control-plane-batch-020
- Worker: slot-1
- Attempt: d81afaf2-0177-47f1-9af4-cc7127921b9b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:21:10.511Z

## 実行結果

静的監査で18 test宣言・通常登録18ケースを確認。主分類はA=1、D=2、U=15、B=C=E=F=0。Dの2件はCI実行状況と価値が重複し、いずれも実境界の重要性はA相当。Uは主にGate専用Fixtureの診断・安全な証拠出力の維持価値を削除候補として確定できないもの。テスト実行なし。基準コミットからの変更有無は検証できていない。

## 変更Path

- なし

## 検証

- 静的読取のみ: 対象3ファイル、コンパイル設定、CI workflow／gate登録、関連正式Ticket・要件および一部unit testを確認。テストやGitコマンドは実行していない。

## Findings

- 報告（未検証）: 実行経路: tsconfig.control-plane-tests.json:80,137,141で3対象をコンパイルし、package.json:44-45,52とscripts/quality/run-compiled-tests.ts:44-60,98-122が通常テストを収集する。 .github/workflows/ci.yml:33-39のregularはRUN_DATABASE_INTEGRATION=0。 .github/workflows/ci.yml:41-105,158-199と3 database gate actionの登録には2対象DBケースがなく、別workflow .github/workflows/task-workflow-continuity.yml:42-55も別ファイルのみを指定する。したがって通常CIで2ケースの本体は実行されないが、ローカルの明示条件下で実行可能。実行状況Dと価値Aは重複する。
- 報告（未検証）: tests/integration/awop-05-11-c6-live-transport.test.ts:63 — U: nested app bundleのKeychain bridgeパスを合成配置しjanitorの初期状態を確認。製品Keychain実通信ではなくGate fixtureのパス契約で、独立価値の優先度は未確定。
- 報告（未検証）: tests/integration/awop-05-11-c6-live-transport.test.ts:83 — U: 登録stateのversion 2一致、version欠落・旧版・余分field拒否、runnerId／ownerUserId／origin／restoreGenerationの4つの不一致を分類。fixture検査器の誤判定防止であり製品の登録state受理自体ではない。
- 報告（未検証）: tests/integration/awop-05-11-c6-live-transport.test.ts:2109 — U: Keychain write probeの5つのsave結果を固定診断codeに変換する内部fixture検査。5値はaccess-denied、status-unavailable、not-found、accepted-but-missing、response-unavailable。
- 報告（未検証）: tests/integration/awop-05-11-c6-live-transport.test.ts:2161 — U: 空出力、configuration error、transport設定不正、production-wire-unavailableの分類と、未知出力中の秘密値・パス非露出を確認。Gate証拠の安全性に関わるため単なる書式詳細として削除を確定できない。
- 報告（未検証）: tests/integration/awop-05-11-c6-live-transport.test.ts:2201 — U: 子process終了code 23とSIGTERMを使い、固定startup分類・route進捗・秘密値等の非露出を検査。どちらも同じ登録ケース内の複数assertion。
- 報告（未検証）: tests/integration/awop-05-11-c6-live-transport.test.ts:2286 — U: credentials応答の有効／不正／metadata有無／未知値、body未消費、診断からのcredentialやraw data非露出を検査。fixtureの証拠安全性に価値があるが製品Route自体のテストではない。
- 報告（未検証）: tests/integration/awop-05-11-c6-live-transport.test.ts:2447 — U: 合成Route観測でsession／claim／heartbeat／resultのstageと状態を分類し、raw responseが出ないことを確認。
- 報告（未検証）: tests/integration/awop-05-11-c6-live-transport.test.ts:2505 — U: session DB観測のconnected、offline、closed、invalidated、別Runner、欠落、未観測、未知の8分類とID非露出を検査。実DBクエリではなく診断分類関数。
- 報告（未検証）: tests/integration/awop-05-11-c6-live-transport.test.ts:2536 — U: 合成Result要求のProtocol／digest／identity照合、固定エラー分類と秘密情報非露出を検査。実Routeの認可判断とは区別する。
- 報告（未検証）: tests/integration/awop-05-11-c6-live-transport.test.ts:2757 — U: completed／timed-out、heartbeat閾値の前後、未知・不正値を固定診断に変換しraw値を隠す。
- 報告（未検証）: tests/integration/awop-05-11-c6-live-transport.test.ts:2804 — U: 合成journalの対象／別operation、status、resultのobject／null／その他／欠落、理由allowlistと値の非露出を確認。
- 報告（未検証）: tests/integration/awop-05-11-c6-live-transport.test.ts:2942 — U: R12固定VM fixture IDと引数列、guest／host入力欠落、相対パス拒否を確認。実VMではなくGate起動前提。
- 報告（未検証）: tests/integration/awop-05-11-c6-live-transport.test.ts:3008 — U: Result待機が有限で、観測Taskと起動目安を超え全体timeout未満であることを確認。Gateの偽失敗防止に関連し、実環境の所要時間保証ではない。
- 報告（未検証）: tests/integration/awop-05-11-c6-live-transport.test.ts:3020 — U: 合成Git repository／worktreeで固定payloadとtracked実行可能script、marker、別repository識別子、shell構文を照合。実RunnerやVM境界の代替ではない。
- 報告（未検証）: tests/integration/awop-05-11-c6-live-transport.test.ts:3146 — U: symlinkを含む実Git fixtureのcanonical root、worktree有無、binding一致／不一致／欠落／不正と診断の機微情報非露出を確認。
- 報告（未検証）: tests/integration/awop-05-11-c6-live-transport.test.ts:3313 — D（価値A）: RUN_DATABASE_INTEGRATION無効時skip、enabled時はmacOS、専用loopback PostgreSQL、installed Runner app、guest bundleとVM hostが必要（同:124-127,857-869,3313-3319）。実TLS／実Route／installed Runnerを通る登録・失敗時副作用なし・Task結果／heartbeat・Outbox ACK・同一再送・異payload／越境／stale拒否・再接続・失効Credential拒否を確認（同:3673-3674,3780-3865,3871-3904,3933-3965,3981-4034,4093-4115）。spec:implementation-tasks/05-local-runner/tickets/AWOP-05-11-C6-live-three-repository-gate.md:33-50はこの実境界を要求し、同:63-65はin-process代替では不十分とする。Dは通常CI未実行という意味であり、不要の結論ではない。
- 報告（未検証）: tests/integration/awop-06-01-eligibility/eligibility.test.ts:380 — A: 1登録ケース内で13入力を順番に処理し、受領不可、userId／runnerId null、入力version、reason code・nextOperator・解除条件・解決手順を確認、stale MapではversionFieldも確認（同:380-407）。Project／Task／Runner固定Projectionの組合せと説明可能な拒否を要求するspec:implementation-tasks/06-task-assignment/tickets/AWOP-06-01-I1-eligibility-integration.md:21-36,47-52およびspec:requirements/06-task-assignment.md:27-47に対応。単体テスト tests/unit/awop-06-01-eligibility-reasons-contract.test.ts:184-237,250-263,286-299は一部同じpredicateと入力を扱うがnextOperatorやnull identity等の観測が一致せず、ケース全体のBを立証しない。
- 報告（未検証）: eligibility.test.ts:243-378の13反復パラメータ（個別登録ではない）: client-selected foreign project→PROJECT_SCOPE_MISMATCH/SYSTEM、foreign Task project→同、unassigned Task→ASSIGNEE_REQUIRED/PROJECT_ADMIN_OR_MEMBER、LEFT Membership→MEMBERSHIP_INVALID/PROJECT_ADMIN、disabled Permission→PERMISSION_DISABLED/PROJECT_ADMIN、Viewer enabled Permission→同、full Runner slot→EXECUTION_SLOT_UNAVAILABLE/SYSTEM、Owner limit reached→同、physical capacity exceeds Owner limit→同、execution limit denied→EXECUTION_LIMIT_DENIED/RUNNER_OWNER、Binding runner mismatch→RUNNER_BINDING_MISMATCH/PROJECT_ADMIN_OR_MEMBER、client-selected foreign Runner→同、stale Map→STALE_VERSION/SYSTEMおよびversionField=map。全反復が単一test body内のため前のassertion失敗で後続は実行されない。
- 報告（未検証）: tests/integration/awop-06-02-C1-command-outbox-transaction.test.ts:188 — D（価値A）: RUN_DATABASE_INTEGRATION=1かつDB URLがなければskip（同:19-23,188-192）。実PostgreSQLでclaim／lease／reservation／execution／pending outbox各1件、operation／task／execution／session／generation一致とoperation lookupを確認（同:196-212）。spec:implementation-tasks/06-task-assignment/tickets/AWOP-06-02-C1-command-outbox-transaction.md:20-34の同一transaction・identityに関連するが、成功時のみでありrollbackや実再送はこのケース単独では証明しない。unit mockは実DBの代替にならない。
- 報告（未検証）: 登録数: C6が16宣言／16ケース、eligibilityが1宣言／1ケース（13反復）、outboxが1宣言／1ケース。合計18宣言／18ケースで動的にtestを登録するループは確認していない。C6の内部テーブルやassertionループも追加ケースではない。CIでのskip、失敗、pass件数は静的な条件推定であり、今回の実測結果ではない。
- 報告（未検証）: Uが多い理由: C6の診断検査は製品公開APIではなくGate fixtureに対する検査だが、spec:implementation-tasks/05-local-runner/tickets/AWOP-05-11-C6-live-three-repository-gate.md:35-50は安全な証拠と実Gateを要求する。診断の可削除性・重複を十分に比較していないためC/B/E/Fと断定しない。以前の監査分類は利用していない。

## Follow-up

- Uの15件について、Gate診断の安全な証拠出力に必要な観測と代替テストを個別に比較し、維持／統合／削除を判断する。
- CIでのD相当2件を専用環境のGateに組み込むか、別途実行・受入の責任を明示する。installed Runner／VMの前提と副作用について実行前に別途承認する。
- 指定baseline 926772ffe2e8b13644de942190671860012db6c7と実際の監査対象HEADの一致を読み取り専用のGit確認で検証する。
