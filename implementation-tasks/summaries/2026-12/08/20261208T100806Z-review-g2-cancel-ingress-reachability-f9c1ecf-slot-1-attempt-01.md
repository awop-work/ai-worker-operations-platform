# review-g2-cancel-ingress-reachability-f9c1ecf 実行Summary

- Task: review-g2-cancel-ingress-reachability-f9c1ecf
- Worker: slot-1
- Attempt: 88017d52-45c7-4448-b3c3-5db65ee097ae
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T10:08:06.505Z

## 実行結果

指定範囲の静的調査では、旧 Task Cancel 受付への production caller は見つからなかった。Rust の受付 writer がないことによる、旧ランタイムの外部公開済み機能の回帰は確認できない。一方、旧 Repository を直接呼ぶ利用では挙動が異なり、Cancel 自体は未接続のまま要求されている機能である。production composition の全経路は指定範囲外のため、到達不能を全体について断定するには証拠が足りない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD HEAD^{tree}（固定 Control Plane）: HEAD 3b8ce9681b0e376e10e9998071073d170d0bdc92、tree ce546746cb9762a0b8bcbb5063664283bc2466f5 を確認。
- 指定範囲の rg 検索、ソース読取、候補テストとの差分確認: 読み取りのみ。テスト実行なし。Web は 083ff941dacca91d8f793c5b18ef40dfcac003c0、spec は 1b4d7967a89e55a57ed8a07c58ef19822430d8a9。調査対象の Web src と spec 指定パスに未コミット変更なし。

## Findings

- 報告（未検証）: ケース: Browser 受付。Web src 全体の Cancel 検索では、project-dashboard/project-dashboard.tsx:640 と :1957 に操作状態の表示、:2057 に整理状況の表示があるが、Task Cancel の送信呼び出しは見つからない。旧 Control Plane の src/app/api でも Task Cancel route は見つからず、projects/dashboard-read/route-serialization-task-details.ts:137 は表示値のシリアライズである。確認範囲では公開済み受付と判断できない。
- 報告（未検証）: ケース: Runner 受付。旧 src/app/api/runner/v1/remote-cancel/claim/route.ts:30、results/route.ts:34、post-revert-confirmations/route.ts:31 は、それぞれ既存 handoff の取得・結果・確認を扱う後続入口であり、Task の Cancel 開始を呼ばない。Runner リポジトリは指定範囲外なので、Runner 側の全送信経路は未検証。
- 報告（未検証）: ケース: 旧 Control Server Repository。src/control-server/task-assignment/task-state-repository.ts:1536 は cancel を実装し、:1545 から cancelTaskInTransaction を呼ぶ。tests/integration/awop-07-11-c0-cancel-state-machine.test.ts:400 と awop-07-11-c2-cancel-auth-offline-races.test.ts:319 は直接呼び出す。指定された API、task-assignment、auth 範囲の検索では production の .cancel() 呼び出しは見つからなかった。同 Repository の他の production 利用は queue/queue-repository.ts:1071 の WAITING 遷移、claim-reservation/claim-reservation-waiting-resume.ts:634 の再開、implementation-done-fact-repository.ts:729 の REVIEW 遷移である。したがって Repository 直呼びでは旧機能があり、公開入口からの到達は未確認。
- 報告（未検証）: ケース: 要件。requirements/07-conflict-and-gates.md:323 は Cancel 受付時の CANCELING 遷移と Execution 無効化を要求し、:352–354 は操作者権限を定義する。requirements/09-interface-and-artifacts.md:62 は権限・状態に応じた Cancel 操作を要求する。AWOP-07-11-C0-cancel-state-machine.md:22 は新規公開 Endpoint を追加しない範囲を明記する。要求があることと、旧 runtime に受付が接続済みであることは別の判断となる。
- 報告（未検証）: ケース: Rust の terminal と cleanup。crates/awop-control-plane/src/cancel.rs:39 は純粋な受付判定であり永続化しない。runner_remote_cancel_result.rs:345、:361 と runner_remote_cancel_recovery.rs:82 は既存 handoff から terminal を適用し、runner_remote_cancel_terminal.rs:130 は CANCELING を条件に CANCELED へ更新する。cancel_safety_outbox.rs:66 は既に CANCELING である Task を扱う。これらは開始 writer の代替ではないが、既存の中間状態に対する別の production 処理である。
- 報告（未検証）: 候補テストの差分では、crates/awop-control-plane/tests/browser_auth_http.rs、database_contract.rs、runner_session_http.rs に変更があるが、確認した追加差分に Task Cancel 受付の追加 coverage は見つからない。既存 browser_auth_http.rs:9812 の remote-cancel テストは CANCELING と handoff を直接投入して後続を検証する。これは受付の end-to-end 証拠にはならない。

## Follow-up

- 結論を確定するには、旧 Control Server の指定範囲外の production composition、永続化・背景ジョブ、および Runner 側送信元の読み取り範囲を指定し、Cancel Repository と一般遷移への間接呼び出しを確認する必要がある。
- 既存 DB に CANCELING や handoff が残る移行ケースでは、Rust の terminal・cleanup の実動作を専用 DB で別途検証する必要がある。今回の契約ではテスト実行は禁止されている。
