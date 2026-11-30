# test-audit-control-plane-batch-029 実行Summary

- Task: test-audit-control-plane-batch-029
- Worker: slot-3
- Attempt: b2004373-9bb1-4b76-bbcb-b97a1f003a73
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:38:43.761Z

## 実行結果

静的な独立調査で18件のtest宣言・18登録ケースを確認。暫定分類はA=16、U=2、B=C=D=E=F=0。登録を生成するループはなく、1テスト内に3シナリオのループがある。Aは対象内で識別できる重要な実DB境界を根拠とする暫定判定であり、全テスト群を横断した唯一性までは証明していないため、調査結果はpartialとする。実行・ファイル変更なし。

## 変更Path

- なし

## 検証

- 静的調査のみ: 4対象ファイル、CI設定、DB gate設定、対象仕様・Ticketを読取。テストやコマンドは実行していない。

## Findings

- 報告（未検証）: 基準: coordinator指定 baseline 926772ffe2e8b13644de942190671860012db6c7。開始時の提供git statusは926772fを示すが、現在のHEADや作業ツリーは独立に検証していない。後続変更の証拠は今回の読み取りでは見つかっていない。
- 報告（未検証）: 実行条件と価値は別軸。package.json:43-45,52およびscripts/quality/database-gate-test-paths.ts:4-9,109-123から、4ファイルは通常checkのDBゲート除外対象。.github/workflows/ci.yml:33-39,41-45,91-92ではPRのcritical DB gateにC0/C2が入り、child/C1は入らない。workflow_dispatch時は同workflow:158-199と.github/actions/run-product-database-gates/action.yml:36-51により4ファイルすべてがproduct DB gateに入る。後者は手動実行可能なので、PRで実行されないことだけを理由にDとはしない。
- 報告（未検証）: DB gateは.github/actions/run-database-gate/action.yml:31-35,65-88でopt-in、対象実行、TAP検証を行い、.github/actions/setup-database-integration/action.yml:61-73,113-135のloopback専用DB設定はchildの条件tests/integration/awop-07-10-production/child-task-replan.test.ts:37-56も満たす。他3ファイルもopt-in専用DBで実行される。実際のCI履歴・成功は確認していない。
- 報告（未検証）: 仕様根拠: specのrequirements/07-conflict-and-gates.md:216-228,321-368、およびimplementation-tasks/07-conflict-and-gates/tickets/AWOP-07-10.md:13-22,30-42、AWOP-07-11-C0-cancel-state-machine.md:24-35、AWOP-07-11-C1-cancel-diff-review.md:21-41、AWOP-07-11-C2-cancel-auth-offline-races.md:33-54。以下のパスはcontrol-plane相対。
- 報告（未検証）: A tests/integration/awop-07-10-production/child-task-replan.test.ts:785 — production child replan creates ... WAITING parent ...: 承認内proposalから実DB上の子Task、前提および親子依存、親・Execution WAITING、予約保持とproposal COMMITTED、重複拒否を一連で確認。
- 報告（未検証）: A tests/integration/awop-07-10-production/child-task-replan.test.ts:830 — production child replan can claim an overlapping child range ...: 保持中の親予約と重複する子claimは許可、無関係な重複Taskは予約競合で拒否しREADY維持。実claim transactionとの接続が重要。
- 報告（未検証）: A tests/integration/awop-07-10-production/child-task-replan.test.ts:868 — production child replan keeps an active parent ...: Worker result経由の入力で独立した親範囲のみ継続し、Task scope/version、元repository scope、Execution RUNNINGを実DBで確認。
- 報告（未検証）: U tests/integration/awop-07-10-production/child-task-replan.test.ts:891 — production child replan ignores caller Contract/parent context ...: 禁止範囲proposalを拒否し子Task・予約を作らないことを確認。承認済み契約の境界として重要だが、実DBの同一入力・同一故障を検出する他テストの有無を十分比較していない。タイトル全体、とくにparent contextの偽造全パターンを独立に検証したとは断定しない。
- 報告（未検証）: A tests/integration/awop-07-10-production/child-task-replan.test.ts:910 — out-of-Contract proposal WAITING ... Requester approval: RESERVED/OPENとRequest承認待ちから承認後の再送で子Taskと新planが確定し、旧Executionのcontractが維持されるフロー。
- 報告（未検証）: A tests/integration/awop-07-10-production/child-task-replan.test.ts:958 — rolls back child reapproval ... stale: audit portで同transaction内の予約をIN_DOUBTに変更しstale拒否を誘発、Request・proposal・contract version・親TaskのrollbackをDB確認。実際の並列raceを再現するものではない。
- 報告（未検証）: A tests/integration/awop-07-10-production/child-task-replan.test.ts:997 — Requester rejects pending Contract: 拡張contractへの拒否後に再送しても子Taskが生成されず、予約がRESERVED/OPENに残る。承認フローの否定系。
- 報告（未検証）: A tests/integration/awop-07-11-c0-cancel-state-machine.test.ts:319 — Cancel retries audit lock serialization failures atomically and bounds failures: 1登録ケース内の逐次3シナリオは(failures=1, SQLSTATE=40001, attempts=2, success)、(3,40001,3,failure)、(3,23505,1,failure)。proxyで障害を注入し、成功時の単一Audit/historyと失敗時のTask/version/Audit/history rollback、エラーの秘匿を確認。独立登録された3ケースではなく途中失敗時は後続シナリオが実行されない。
- 報告（未検証）: A tests/integration/awop-07-11-c0-cancel-state-machine.test.ts:386 — moves a claimed Task to CANCELING ...: Task、Claim、Lease、Execution、旧Command、新Safety command、履歴、Auditを実DBで照合し旧Execution無効化、再cancel拒否を確認。テスト内部のoperationループはSTATE_UPDATE、RESULT、ARTIFACT、RESUME、FINALIZER、GITの6値で、6登録ケースではない。各operationは実際のAPI呼び出しではなくaccess判定関数に渡される。
- 報告（未検証）: A tests/integration/awop-07-11-c0-cancel-state-machine.test.ts:523 — cancel preserves already accepted durable Safety work: 保留中の受理済EXECUTION_REPORT safety commandがcancel後もPENDINGで残ることを実DBで確認。
- 報告（未検証）: A tests/integration/awop-07-11-c0-cancel-state-machine.test.ts:592 — rechecks active Membership and current assignee ...: 偽装PROJECT_ADMINを持つ非assignee、およびmembership失効済assigneeのcancelを両方拒否する実DB認可。
- 報告（未検証）: U tests/integration/awop-07-11-c0-cancel-state-machine.test.ts:681 — rejects cancel for DONE ...: DONEに対する専用拒否コードとTask状態/version不変をDBで確認。重要な仕様境界だが、他のDBテストとの同一検出範囲について十分な比較証拠がない。
- 報告（未検証）: A tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:316 — releases reservations and cancels only when Snapshot evidence has no difference: Snapshot証拠からCANCELED、予約RELEASED、Reviewなし、既存Artifact/Checkpoint不変を実DBで確認。
- 報告（未検証）: A tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:346 — keeps reservations and creates an OPEN review for a difference: ACKNOWLEDGED PUSHを含む評価によりTaskはCANCELING、予約REVIEW、Review OPEN/decision nullを保持。
- 報告（未検証）: A tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:371 — rejects stale Task/Reservation versions and a different Project context: stale Task version、他Project、予約version不一致をそれぞれ拒否し、予約HELD/version 0を維持。
- 報告（未検証）: A tests/integration/awop-07-11-c1-cancel-diff-review.test.ts:404 — authorizes the decision ... before KEEP_CHANGES: Reviewを作成後、不正actorの決定を拒否し、正常actorでも通常workflow復帰条件を満たさないKEEP_CHANGESを拒否、Task CANCELING維持。
- 報告（未検証）: A tests/integration/awop-07-11-c2-cancel-auth-offline-races.test.ts:297 — persists one scoped Cancel Audit ... Project/Version race once: 同一versionのcancelを同時に2件投げ、成功1・拒否1、Task/version、Claim/Lease/Executionと単一Auditのactor、対象、日時、reasonを確認。
- 報告（未検証）: A tests/integration/awop-07-11-c2-cancel-auth-offline-races.test.ts:378 — rolls back the cancel mutation when its Audit Append Port fails: append例外および不正audit IDの2障害を注入し、validation failureやappend不実行、Task/Claim/Lease/Execution/history/Auditのrollbackを確認。
- 報告（未検証）: 宣言数・登録数内訳: child 7/7、C0 5/5、C1 4/4、C2 2/2。C0の3シナリオと6 operationは登録展開でなくテスト本体の反復。各ケースには複数assertionがあり、上記分類は個々のassertion削除許可を意味しない。B/Eに必要な同一境界・結果・故障を備える具体的代替は確定できず、Fの互換性・動的参照の網羅も未確認。

## Follow-up

- A判定の全suite横断の一意性、およびUの2件について同一入力・結果・故障を検出する代替テストの有無を調査する。
- CI実績の確認が必要なら、対象サービス・リソース・読み取り範囲を明示して別途許可を得る。
