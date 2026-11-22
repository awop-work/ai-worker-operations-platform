# test-audit-control-plane-batch-028 実行Summary

- Task: test-audit-control-plane-batch-028
- Worker: slot-3
- Attempt: 3e7f2afd-02b4-486f-b6b2-ed9739d6313f
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:36:58.071Z

## 実行結果

静的監査: 宣言12件、登録されるテストケース12件。主分類 A=3、D=8、U=1、B/C/E/F=0。Dの8件は通常CIのビルド対象外という実行状態による分類であり、そのうち7件には重要な振る舞いを検出する価値がある。テスト実行・ファイル変更・外部接続は行っていない。基準コミットは指定された926772ffe2e8b13644de942190671860012db6c7で、後続変更の証拠は確認していないが、現在HEAD自体は検証していない。

## 変更Path

- なし

## 検証

- 静的読取: 対象3ファイル、package.json、tsconfig、CI workflow/actions、compiled test runner、対象Ticket・要件: 実施。テストやコマンド実行は契約により行っていない。CI実績と現HEADは未確認。

## Findings

- 報告（未検証）: 集計方法: 3ファイルを全文確認。test宣言は2+2+8=12件、動的登録は0件。tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:157 内の2ループはテスト登録ではなく単一テスト内の8回の入力検査であり、入力はversion=-1, 1.5, NaN, Infinity, "1", nullおよびfield=continuableScope, dependentScope。複数assertも別ケースとして数えない。
- 報告（未検証）: CI経路: package.json:43-45,51-53 と scripts/quality/run-compiled-tests.ts:44-60,71-85,98-122 はコンパイル済みtestを収集しDB gateを除外する。tsconfig.control-plane-tests.json:118-119 は最初の2ファイルを含むが、3番目のルート直下のファイルは同設定の明示リストや141行のサブディレクトリ用globに含まれず、tsconfig.repository-maintenance.json:28-38、tsconfig.repository-remaining.json:33-105にも含まれない。非Markdown参照検索でも直接実行入口は見つからない。通常のクリーンなCIビルドでは3番目の8件は実行されない。既存distの残存物や別の未確認の外部起動は否定できない。
- 報告（未検証）: DB CI: .github/workflows/ci.yml:33-39,41-90,158-199 は通常チェックでDBを無効にし、PR critical gateに07-07を、手動product gateに両DBファイルを含める（.github/actions/run-product-database-gates/action.yml:23-34）。.github/actions/setup-database-integration/action.yml:7-13,48-73 と .github/actions/run-database-gate/action.yml:31-35 は専用ローカルDBとopt-inを設定する。したがって07-05は手動gate、07-07はPRおよび手動gateに実行入口があり、単にopt-in式だからDとはしない。
- 報告（未検証）: tests/integration/awop-07-05-c1-conflict-reevaluation-races.test.ts:269 — A: receipt rejects a Decision whose Map Snapshot changed before application。実DBで決定保存後に別クライアントがMap versionを変更し、Serializable再確認のrejected、stale code、再評価要求、変更種別MAP_VERSIONを検証。stale拒否の実境界であり、spec/implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-05-C1-conflict-reevaluation-races.md:22-40のACに対応。
- 報告（未検証）: tests/integration/awop-07-05-c1-conflict-reevaluation-races.test.ts:313 — A: Map update waits behind a recheck until the caller commits its apply mutation。実DBの2 transactionを同期し、再確認とTask更新のcommit前にMap更新が完了しないこと、commit後に完了することを検証。ロック競合の保証はunit mockに代替できない。50ms後の非完了確認はスケジューリング遅延でも成立し得るため競合開始の証明としては限定的。
- 報告（未検証）: tests/integration/awop-07-07-c2-gate-auth-race.test.ts:282 — U: requires the local dedicated awop_test database when integration is enabled。opt-in時にURLが許可された専用DBを指すかをassertし、誤設定の安全ガードとして価値があるが、分類基準Aの製品契約等に当たるか、同一境界を検出する独立した代替があるかは未確定。通常opt-inなしではskip、DB gateでは実行可能。
- 報告（未検証）: tests/integration/awop-07-07-c2-gate-auth-race.test.ts:289 — A: serializes simultaneous Human Gate decisions and appends one history event。実DBの2クライアントによる同時判断で成功1・競合拒否1、Gateの状態とversion、履歴・Decision・Audit各1件およびactor等を検証。spec/implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-07-C2-gate-auth-race-tests.md:21-40 の同時判断・監査ACを検出。認可喪失のraceそのものはこのケースでは検証しない。
- 報告（未検証）: tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:101 — D、価値面A: connects the C0 Proposal to child/dependency hand-off and replans the parent ranges。C0提案から子作成候補、独立/依存scope、継続と待機、依存、Reservation保持を一括検証。spec/requirements/07-conflict-and-gates.md:216-228 および対象ticket:13-16,19-39に対応する重要フローだがCI build対象外。
- 報告（未検証）: tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:136 — D: uses the server-read parent Task version for the WAITING transition CAS。version 7を渡してWAITINGになることのみを検証し、渡したversionの使用やCASを観測しない。src/control-server/workflow/parent-task-replan-waiting.ts:733-745,769-785 では値をvalidatorのexpected/current双方に渡すが、テストは値を固定値に置き換える回帰を検出できない。CI build対象外という別のD根拠もある。
- 報告（未検証）: tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:157 — D、価値面A: rejects invalid versions and either parent range outside the parent scope。1登録内でversion 6種類とscope field 2種類を反復し、入力エラーとfieldを検証。外側scopeの両入力を同じエラーfieldで検証している。入力境界保護だがCI build対象外。
- 報告（未検証）: tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:178 — D、価値面A: rejects a child dependency that closes a cycle through the parent。親経由のcycleをCYCLEエラーとして拒否する重要な依存関係保護だがCI build対象外。
- 報告（未検証）: tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:197 — D、価値面A: moves the parent to WAITING when no independent range remains。継続範囲なしで親WAITING、継続NONE、依存scopeを検証し、spec/requirements/07-conflict-and-gates.md:226-228に対応するがCI build対象外。
- 報告（未検証）: tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:216 — D、価値面A: rejects a replan without the current parent Execution。Execution欠落を専用エラーで拒否する境界だがCI build対象外。
- 報告（未検証）: tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:231 — D、価値面A: rejects a stale parent Execution。提案時と現行Executionの不一致をcandidate.parentExecutionIdエラーで拒否するstale保護だがCI build対象外。
- 報告（未検証）: tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:246 — D、価値面A: rejects a parent whose Change Reservation is not confirmed HELD。RELEASEDなReservationを専用エラーで拒否し、対象ticket:21-34のReservation維持に関わるがCI build対象外。
- 報告（未検証）: B/Eの同一入力・結果・故障に対応する具体的代替は確認できなかったため指定しない。07-10のD分類は削除推奨を意味しない。CI接続の復旧または実際に同等の代替を確認することが先決。

## Follow-up

- 07-10の8件をCIに再接続するか、各ケースと同じ境界・結果・故障を検出する代替を個別に確認する。特にversion CASケースは実際のversion利用または永続化CASを観測できる検証が必要。
- 07-07の専用DB設定チェックが他の安定したテストと同一境界で重複するかを調べ、Uを確定する。
