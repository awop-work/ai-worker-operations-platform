# test-case-audit2-runner-immediate-deletion-02 実行Summary

- Task: test-case-audit2-runner-immediate-deletion-02
- Worker: slot-2
- Attempt: 992c5c2a-2e8b-49be-869f-1c26691a8bd3
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-19T05:21:23.155Z

## 実行結果

指定コミットで30宣言を確認した。実装経路と固定代替の照合が不足する項目は未判定とした。リポジトリは変更していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 8b19f239580201c5b686fb65d7850c9439cbde6f
- 静的照合: 対象のunit testは package.json:15,21,22 と .github/workflows/ci.yml:72,75 によりCIで実行される。テストや実機操作は実行していない。
- CASE|tests/unit/awop-05-08-egress-policy.test.ts|60|削除可|宛先分類と既定拒否を直接検査するが、現行通信経路から判定関数が呼ばれず、この観測は通信遮断を検証しない。|src/security/egress-policy.ts:443; src/security/egress-connection.ts:252; src/runtime/installed-vm-task-boundary.ts:259; requirements/05-local-runner.md:161: 静的照合
- CASE|tests/unit/awop-05-08-egress-policy.test.ts|85|削除可|private宛先と明示許可の判定は未接続helperの観測で、現行通信の許可・拒否を検証しない。|src/security/egress-policy.ts:443; src/runtime/installed-vm-task-boundary.ts:259; requirements/05-local-runner.md:163: 静的照合
- CASE|tests/unit/awop-05-08-egress-policy.test.ts|118|削除可|origin一致とDNS解決のhelperは現行通信経路から呼ばれず、実通信の入口で同じ保証を与えない。|src/security/egress-connection.ts:247; src/runtime/installed-vm-task-boundary.ts:259: 静的照合
- CASE|tests/unit/awop-05-08-egress-policy.test.ts|197|削除可|requester呼出し回数を検査するが、この要求helperは現行通信経路に接続されていない。|src/security/egress-connection.ts:360; src/runtime/installed-vm-task-boundary.ts:259: 静的照合
- CASE|tests/unit/awop-05-08-egress-policy.test.ts|229|削除可|A・AAAA解決結果と固定先を検査するが、解決helperは現行通信経路に接続されていない。|src/security/egress-connection.ts:247; tests/unit/awop-05-08-egress-policy.test.ts:235: 静的照合
- CASE|tests/unit/awop-05-08-egress-policy.test.ts|260|削除可|解決失敗やprivate回答時のrequester未実行は、現行通信に接続されていないhelper上の観測である。|src/security/egress-connection.ts:327; tests/unit/awop-05-08-egress-policy.test.ts:287: 静的照合
- CASE|tests/unit/awop-05-08-egress-policy.test.ts|305|削除可|resolver objectのA・AAAA呼出し形式は、現行通信に接続されていないhelper固有の観測である。|src/security/egress-connection.ts:247; tests/unit/awop-05-08-egress-policy.test.ts:311: 静的照合
- CASE|tests/unit/awop-05-08-process-group.test.ts|132|未判定|不正な停止・待機時間をprocess操作前に拒否する観測がある。Resource正規化入口がこれらの全入力を排除する証拠を確認できなかった。|src/security/process-group.ts:449,481,660; src/security/resource-limit-gate.ts:163,214: 静的照合
- CASE|tests/unit/awop-05-08-process-isolation.test.ts|122|未判定|getterを読まず拒否する観測がある。installed VMの環境は空だが、他のowner policy入口にgetterが到達しないことを確認できなかった。|src/runtime/installed-vm-task-boundary.ts:266; src/execution/task-execution-gate-preparation.ts:228; src/security/process-isolation.ts:286: 静的照合
- CASE|tests/unit/awop-05-08-process-isolation.test.ts|132|未判定|許可キーの欠落と明示undefinedを区別する。installed VM以外の入力可能性と、この区別の製品上の必要性を確認できなかった。|src/runtime/installed-vm-task-boundary.ts:266; src/security/process-isolation.ts:286: 静的照合
- CASE|tests/unit/awop-05-08-process-isolation.test.ts|166|未判定|環境Proxyによる同期再入中のWorktree失効を検査する。現行の全owner policy入口で再入が不可能か確認できなかった。154行は準備前後の失効であり同じ入力ではない。|tests/unit/awop-05-08-process-isolation.test.ts:154,166; src/security/process-isolation.ts:443; src/execution/task-execution-gate-preparation.ts:228: 静的照合
- CASE|tests/unit/awop-05-08-runner-entrypoint.test.ts|191|未判定|任意依存の個別不正と検証順序を検査する。installed serviceが同じ不正構成を取り得るか、固定代替があるかを確認できなかった。|src/runtime/main.ts:800; tests/unit/awop-05-11-c2-production-host.test.ts:747: 静的照合
- CASE|tests/unit/awop-05-08-runner-entrypoint.test.ts|265|残す|正規化済みadapterをproduction entrypointに渡して接続・切断を確認する。installed serviceの別入口のテストは同じadapter入力を直接検査しない。|src/runtime/main.ts:800; tests/unit/awop-05-08-runner-entrypoint.test.ts:268; tests/unit/awop-05-11-c2-production-host.test.ts:268,589: 静的照合
- CASE|tests/unit/awop-05-08-runner-entrypoint.test.ts|379|未判定|不完全なadapterで接続とrunを開始しないことを検査するが、余剰キーを含むこの入力が現行hostで到達可能か確認できなかった。|src/runtime/main.ts:800; tests/unit/awop-05-08-runner-entrypoint.test.ts:384: 静的照合
- CASE|tests/unit/awop-05-08-runner-entrypoint.test.ts|433|残す|直接起動の診断にDISABLEDとTask受付停止が含まれない故障を検出する。実コマンドの同じ診断を確認する固定代替は確認できなかった。|src/runtime/main.ts:657,814; tests/unit/awop-05-08-runner-entrypoint.test.ts:433: 静的照合
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|816|未判定|旧metadata verifierの非対応環境と各検証失敗時の停止を検査する。現行配布入口が同じ不適合を拒否する証拠を照合できなかった。|distribution/verifier.ts:167; requirements/05-local-runner.md:167; .github/workflows/ci.yml:116: 静的照合
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|863|未判定|manifestのnotarization失敗で後続検証を行わない。現行配布入口で同入力が拒否される証拠を確認できなかった。|distribution/verifier.ts:167; requirements/05-local-runner.md:167: 静的照合
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|880|未判定|artifact名不一致を検証前に拒否する。現行配布入口の同条件を照合できなかった。|distribution/verifier.ts:167; tests/unit/awop-05-10-c0-distribution-signing.test.ts:880: 静的照合
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|896|未判定|実ファイルのdigestと未実施の署名・notarizationを検査する。現行配布入口に同等の実digest観測があるか確認できなかった。|distribution/verifier.ts:326; tests/integration/awop-05-10-c0-distribution-signing.test.ts:72; .github/workflows/ci.yml:116: 静的照合
- CASE|tests/unit/awop-05-10-c0-distribution-signing.test.ts|944|未判定|旧local-state関数のmigration、resetと不正入力を検査する。現行runtimeでのmigrationと再起動時の安全状態を確認できなかった。|distribution/local-state.ts:180,216; requirements/05-local-runner.md:167: 静的照合
- CASE|tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts|171|残す|不正version、previousVersion、availability、余剰キーを個別に拒否し安全なCLI出力を確認する。56行は複数項目が同時に不正な入力であり個別退行を検出できない。|tests/unit/awop-05-10-r6-c3-runner-installation-cli.test.ts:56,171: 静的照合
- CASE|tests/unit/awop-05-10-r7-app-onboarding.test.ts|214|残す|入力を含む登録例外の際にserviceを起動せず秘密を出力しない。256行はHTTP 403であり、入力を含む例外を直接検査しない。|tests/unit/awop-05-10-r7-app-onboarding.test.ts:226,249,256,283; src/runtime/main.ts:1354: 静的照合
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|94|残す|409・503後にchannelが返す分類と次の送信成功を確認する。141行は失敗時のSession通知を検査するが、次の送信は検査しない。|tests/unit/awop-05-11-c2-task-transport.test.ts:105,107,141; src/transport/task-transport-http.ts:293,1110: 静的照合
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|112|残す|明示認証失敗・409 stale後のchannel失効と再送拒否を確認する。141行は409 staleと閉鎖後のchannel返却値を検査しない。|tests/unit/awop-05-11-c2-task-transport.test.ts:112,116,141; src/transport/task-transport-http.ts:1144: 静的照合
- CASE|tests/unit/awop-05-11-c2-task-transport.test.ts|121|残す|一時的503後に同じSession IDのままheartbeat送信を再開できることを確認する。141行は失敗後の成功送信を検査しない。|tests/unit/awop-05-11-c2-task-transport.test.ts:121,128,141; src/transport/transport-session.ts:232; requirements/05-local-runner.md:94: 静的照合
- CASE|tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts|62|未判定|各Host操作の欠落を拒否するが対象はtest-only factoryである。共有される検証が現行installed Hostの故障を検出するか確認できなかった。149行は別の境界オブジェクトを検査する。|src/security/vm-task-os-boundary.ts:1288; tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts:62,149: 静的照合
- CASE|tests/unit/awop-07-12-r6-production-host.test.ts|155|残す|installed Task構成にpublisherが注入されない退行を検出する。実際のpublish内容までは検査しないが、同じ注入の固定代替は確認できなかった。|tests/unit/awop-07-12-r6-production-host.test.ts:181,219; src/runtime/remote-cancel-production-host.ts:1684,2114: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|262|残す|親宣言は268行のAuthority HTTP失敗ケースを実行する。親を削除すると子も消えるため、固定代替なしに同時削除できない。別操作の成功応答を受理する観測の妥当性は別途確認が必要。|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:262,268,276,872; src/cancel/remote-cancel-http.ts:300: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|268|残す|Authority inspectの400・401・503を拒否、認証、一時障害に分類する。872行はpost-Revert入口であり、Authority呼出しと例外を検査しない。|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:268,872; src/cancel/remote-cancel-http.ts:207,300: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|849|残す|post-Revertのtimeoutで要求をabortしUNAVAILABLEを返すことを確認する。1020行のResult送信は共通postを使うが、同じpost-Revert入口を直接検査しない。|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:849,861,1020,1048; src/cancel/remote-cancel-http.ts:180,649: 静的照合

## Findings

- 報告（未検証）: egressの7宣言を削除可能と判断したのは、対象helperが現行通信経路に接続されていないためであり、要件上の通信遮断が実装・検証済みという意味ではない。
- 報告（未検証）: 台帳の移設条件は現時点で満たされているとは限らない。特にHeartbeatとAuthorityのケースは、指定された代替先に必要な入力または観測がない。

## Follow-up

- 未判定の宣言について、現行配布入口、owner policyの全入力経路、停止時間の正規化、test-only VM検証の共有範囲を追加照合する。
