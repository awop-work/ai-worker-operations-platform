# test-audit-control-plane-batch-026 実行Summary

- Task: test-audit-control-plane-batch-026
- Worker: slot-3
- Attempt: 63f623ab-f3e5-4104-a68e-2555a7db5c61
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:31:08.903Z

## 実行結果

静的調査のみ。対象は14個のtest宣言から18ケースを登録する。暫定主分類はA=15、D=3、B=C=E=F=U=0。Aは対象範囲で確認した検出上の役割に基づく暫定判定で、全テストにわたる一意性の証明ではない。Conflict側のDはCI実行状態であり、検出価値を否定しない。

## 変更Path

- なし

## 検証

- 静的ファイル閲覧・検索: 対象2ファイルの全test宣言とループ展開、package.json、CI workflow/gate条件、および関連要件を確認。実行・変更・外部接続なし。

## Findings

- 報告（未検証）: 基準は指定された926772ffe2e8b13644de942190671860012db6c7。現在のGit HEADはツール上検証していないため、同一であることや後続変更の有無は未確認。過去の監査分類は参照していない。
- 報告（未検証）: CI: .github/workflows/ci.yml:33-39 はRUN_DATABASE_INTEGRATION=0で通常checkを実行。:41-45, :68-89 のPR専用critical gateはsafetyファイルを指定し、.github/actions/run-database-gate/action.yml:31-35, :79-98 がintegration有効で実行する。専用DBの準備条件は.github/actions/setup-database-integration/action.yml:7-10, :61-73。実際のCI成功履歴は未確認。
- 報告（未検証）: Conflictファイルは.githubの登録検索で該当なし。通常checkはpackage.json:45, :52とscripts/quality/run-compiled-tests.ts:44-60, :98-110でcompiled testを収集し、対象のskip条件 tests/integration/awop-07-01-conflict-input-scope.test.ts:501-503, :519-521, :532-534 によりDB無効時skip。workflow_dispatchのDB gateにも対象名の登録は見つからず、現行CIの条件では3件とも実質未実行なので主分類D。手動でintegration有効かつ専用DBなら実行可能で、恒久的に実行不能という意味ではない。
- 報告（未検証）: tests/integration/awop-06-09-r4-safety-product-paths.test.ts:524 — A: Heartbeat worker keeps one stable operation identity across Session versions。2回のenqueue/dispatchで同一operation IDを保持し、DB session versionが2になることを検証。冪等性と後続版処理。
- 報告（未検証）: tests/integration/awop-06-09-r4-safety-product-paths.test.ts:583 — A: process Queue discovers and handles an expired Lease without releasing it。期限切れ発見、SAFETY dispatch、Task/ExecutionのWAITING、Lease/Claim/Reservation保持、再enqueueなしをDBで検証。
- 報告（未検証）: tests/integration/awop-06-09-r4-safety-product-paths.test.ts:645 — A: ignores an expiry event after the same Lease has been renewed。enqueue後にLease更新・version増加した場合、dispatch後もTask/Executionおよび更新後Leaseを維持するstale排除。
- 報告（未検証）: tests/integration/awop-06-09-r4-safety-product-paths.test.ts:695 — A: authenticated Runner Result ingress is durably dispatched by the Safety Queue。認証済みResultの永続化、SAFETYへのdispatchおよびoutboxのACKNOWLEDGEDを検証。
- 報告（未検証）: tests/integration/awop-06-09-r4-safety-product-paths.test.ts:758 — A: safe-stop Result release waits for the authenticated Safety Queue dispatch（expired=false）。Result記録直後はLease HELD、worker後RELEASED、Task WAITINGとClaim/Reservation保持をDB検証。
- 報告（未検証）: tests/integration/awop-06-09-r4-safety-product-paths.test.ts:758 — A: current expired WAITING safe-stop Result is accepted but only the Safety worker releases its Lease（expired=true）。期限切れのWAITING Leaseでも受理からworkerによる解放までを同じ複数assertionで検証。
- 報告（未検証）: tests/integration/awop-06-09-r4-safety-product-paths.test.ts:848 — A: current WAITING Lease refuses missing stop proof without Result, Queue or Lease writes。ingress rejectionとResult件数0、outbox/queue/lease変更なしを検証。
- 報告（未検証）: tests/integration/awop-06-09-r4-safety-product-paths.test.ts:848 — A: current WAITING Lease refuses invalid stop proof without Result, Queue or Lease writes。STOP_REQUESTED証明を拒否し同じ永続状態不変を検証。
- 報告（未検証）: tests/integration/awop-06-09-r4-safety-product-paths.test.ts:848 — A: expired WAITING Lease refuses missing stop proof without Result, Queue or Lease writes。期限切れと証明欠落を組み合わせ拒否および無書込みを検証。
- 報告（未検証）: tests/integration/awop-06-09-r4-safety-product-paths.test.ts:848 — A: expired WAITING Lease refuses invalid stop proof without Result, Queue or Lease writes。期限切れとSTOP_REQUESTED証明を組み合わせ拒否および無書込みを検証。
- 報告（未検証）: tests/integration/awop-06-09-r4-safety-product-paths.test.ts:898 — A: a safe-stop event cannot release a Lease renewed after Result ingress。ingress後の更新版Leaseがworker後もHELDであることを確認するstale fencing。
- 報告（未検証）: tests/integration/awop-06-09-r4-safety-product-paths.test.ts:954 — A: Runner command claim never exposes durable Safety worker rows。内部SAFETY outbox行だけの状態でRunner claimがEMPTYとなる境界を検証。
- 報告（未検証）: tests/integration/awop-06-09-r4-safety-product-paths.test.ts:1025 — A: git-operation report ingress is durably applied by the Result worker。同一payload再送を受理、同operationの異なるpayloadを拒否、dispatch前Auditなし・dispatch後ACCEPTED Auditを検証。
- 報告（未検証）: tests/integration/awop-06-09-r4-safety-product-paths.test.ts:1111 — A: Cancel worker delivers a durable Runner cancel and accepts its safe-stop Result。CANCEL dispatch、Runner claimのpayload、safe-stop Result、Lease RELEASEDとcommand ACKNOWLEDGEDを検証。初期状態はfixtureで直接設定し、Cancel全体の状態遷移を通すテストではない。
- 報告（未検証）: tests/integration/awop-06-09-r4-safety-product-paths.test.ts:1247 — A: durable Result ingress is accepted even when the in-memory worker batch is full。容量1のworker batchを占有した後でもResultを永続受理し、command ACKとoutbox行数を検証。
- 報告（未検証）: 展開パラメータ: tests/integration/awop-06-09-r4-safety-product-paths.test.ts:748-757 はexpired=false/trueの2ケース、:836-847 はleaseState=current/expired × proof=missing/invalidの4ケース。safetyファイルは9個の通常宣言＋2個のループ内宣言＝11宣言、実行時登録15ケース。Conflictファイルは3宣言・3ケース。
- 報告（未検証）: tests/integration/awop-07-01-conflict-input-scope.test.ts:501 — D、価値面はA候補: accepts a complete same-Project Conflict input only after relation checks。実DBから同一Projectのtask、impact node、map repository、evidenceおよびinput hashを確認。近傍 tests/integration/awop-07-01-conflict-snapshot-read.test.ts:337-354 も正常snapshotを読むが、同じimpact nodeとevidenceのassertionは確認できず、Bと断定しない。
- 報告（未検証）: tests/integration/awop-07-01-conflict-input-scope.test.ts:519 — D、価値面はA候補: rejects a Task from another Project before creating a Decision input。foreign taskを指定して必要version欠落の例外を確認。Project境界はrequirements/07-conflict-and-gates.md:122に根拠がある。
- 報告（未検証）: tests/integration/awop-07-01-conflict-input-scope.test.ts:532 — D、価値面はA候補: rejects a retired Map Node before hashing the Conflict input。MapVersionNodeをRETIREDにしてinactive参照例外を確認し、finallyで復元する。例外は確認するが、独立したhash未生成の観測はしていない。
- 報告（未検証）: safetyケースの価値根拠はrequirements/13-decisions.md:145およびrequirements/07-conflict-and-gates.md:178, :188。個々のAについて他ファイル全体での代替不存在までは証明できていない。B/Eに必要な同一入力境界・観測結果・故障を満たす具体的代替は確立できず、削除・軽量化の根拠にはしない。

## Follow-up

- 全Aの厳密な一意性とB/E候補の判定には、対応する他のunit・integrationテストを同一入力、観測結果、検出故障で系統的に照合する必要がある。
- Conflict 3ケースのCI実行を求めるか、対象gateへの登録を別途検討する。現在は静的な設定調査のみで、CI履歴・テスト実行結果は確認していない。
