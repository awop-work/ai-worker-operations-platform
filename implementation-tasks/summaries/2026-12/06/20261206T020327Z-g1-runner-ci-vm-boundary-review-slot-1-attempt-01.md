# g1-runner-ci-vm-boundary-review 実行Summary

- Task: g1-runner-ci-vm-boundary-review
- Worker: slot-1
- Attempt: 8abde3c7-62f0-49b4-ac44-86894116370e
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-06T02:03:27.248Z

## 実行結果

ソース照合により、VM Hostのビルド、Guest CPU数の確認、Runnerの実CPU制限プローブは別の経路だと確認した。Coordinator routingのCI観測が提供されていないため、CI 47590574531の4件を特定し、各失敗と原因を対応付けることはできない。

## 変更Path

- なし

## 検証

- 対象ソース、CI workflow、関連要件の読み取り: 完了。読み取り専用レビューのため、テストやVMを実行していない。

## Findings

- 報告（未検証）: 観測: tests/integration/awop-05-11-c6-vm-task-boundary.test.ts:57 はSwift Hostをテストプロセス内で一度ビルドし、各ケースへ実行ファイルをコピーする。ビルドと専用module cacheは一時ディレクトリに隔離され、コンパイル上限は90秒。ビルド失敗時はPromiseが拒否されたままなので、後続のコピー利用ケースも同じ失敗を受ける。
- 報告（未検証）: 観測: 同ファイル:1320 のVM設定ケースは共有Hostビルド後、Guest Agentを別の一時module cacheで最大90秒型検査する。同:1451 のR9設定ケースはコピーに個別署名し、設定チェックを最大60秒実行する。同:1585 のpreflightケースはHostコピーを使いGuestを起動せず分類する。同:2021 のprocess-stopケースはGuest Agentを別途最大90秒でコンパイルし、合成プロセスツリーを検証する。これらがCIで指された4件かどうかは未確認。
- 報告（未検証）: 観測: .github/workflows/ci.yml:109 のSwift module cacheはUnit testsのシェル内だけで設定・削除される。Integration testsには引き継がれず、上記の明示的な一時cacheとも別である。CIはIntegrationの失敗とskipを許容しない。
- 報告（未検証）: 観測: tests/integration/awop-09-22-c3-d0-worker-boundary.test.ts:217 は実Guestではなく合成Hostを使用する一方、同:306 で実際のresource gateを作り、ENABLEDを要求する。src/security/resource-limit-probe.ts:89 はCPU使用量超過による終了を観測期限内に確認できない場合、cpu-limit-not-observedとしてblockerにする。これはGuestのCPU数確認とは別の、負荷と観測時間に依存する経路である。
- 報告（未検証）: 観測: tests/fixtures/awop-05-11-c6-vm-task-boundary/guest-task-control-agent.swift:686 とresource-task-command.sh:15 はGuestのhw.ncpuが4であることを確認する。CPU workloadは直後に正常終了し、CPU時間超過による停止を測っていない。CPU数の一致だけをCPU時間制限の実測と解釈できない。
- 報告（未検証）: 提案: CI観測でコンパイル時間が原因と確認された場合に限り、Integration内のSwift SDK module cacheをジョブ単位の一時領域で再利用することを検討する。実行ファイルの個別コピー、署名、cleanup、各チェックのassertionは維持する。タイムアウト変更は観測された段階と時間に基づき限定する。
- 報告（未検証）: 提案: Worker journalの経路テストと実CPUプローブの検証を切り分ける場合、前者に既存の適切なテスト用注入境界があるか確認し、実プローブの成功・失敗・期限切れとfail-closed動作は別途維持する。製品の制限条件やENABLED判定を緩めない。必要な実行制限を適用できないRunnerをdisabledにする要件はrequirements/05-local-runner.md:165にある。
- 報告（未検証）: 対象検証案: 変更したIntegrationケースを個別実行し、並行負荷下でも同じ検証を維持すること、共有cacheのcleanupと個別署名が保たれることを確認する。CPU側は期限内の超過停止、未観測時のblocker、およびjournalの両CLI経路をそれぞれ確認する。正式な実行コマンドは対象差分と既存テスト構成を確認して決める。

## Follow-up

- Coordinator routingのCI観測として、4件の正確なテスト名、失敗段階、タイムアウトまたはエラー分類を提示してください。これにより各ケースの原因と最小修正案を対応付けられます。
