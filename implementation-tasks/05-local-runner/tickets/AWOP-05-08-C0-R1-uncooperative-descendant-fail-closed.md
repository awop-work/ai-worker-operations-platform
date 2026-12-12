# AWOP-05-08-C0-R1: 未追跡descendant脱出のFail-closed補正

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（PRレビュー追補）
- 種別：受入レビュー追補
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7、[ADR 0003](../../../decisions/0003-local-runner-safety-boundary.md)
- 対応AC：AC-21、20.1共通安全確認
- 親チケット：AWOP-05-08
- 対象Ticket：AWOP-05-08-C0
- 依存：AWOP-05-08-C0、AWOP-05-01-P1

## 目的

PID markerなどの自己申告を返さないdouble-fork／`setsid()`相当のdescendantが、元のprocess group消滅だけを根拠に`SAFE_STOP`へ変換される経路を閉じる。未知のdescendantを安全に列挙・停止できない環境では、成功扱いではなくfail-closedの結果を返す。

## Write Scope

- `src/local-runner/process-group.ts`
- `tests/unit/awop-05-08-process-group.test.ts`
- `tests/integration/awop-05-08-process-group.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-08-C0-R1/`（新規Summaryのみ）

既存のC1〜C3 Source／Test、`src/local-runner/main.ts`、新しいOS sandbox／privileged helper／Network Extension、Package Script、Ticket statusは変更しない。未知のProcessを推測で一括停止する実装も追加しない。

## 対象

- [x] descendantの観測が完全でない場合に`SAFE_STOP`を返さない契約を追加する
- [x] PID markerを返さないdouble-fork／`setsid()`相当fixtureで、元group停止後に脱出を成功扱いしない否定Testを追加する
- [x] 既知descendant残存、観測失敗、signal失敗をそれぞれfail-closed結果へ分類する
- [x] 既存の同一group子／孫process停止、SIGTERM猶予、SIGKILL強制停止を維持する

## 対象外

- macOSの新しいOS隔離方式、署名、notarization、配布
- File／Credential／egress／Resource Policy
- 実Runner Task起動経路への接続
- 未追跡Processを推測でkillするSupervisorの新設

## 受け入れ条件

- [x] descendant観測が未提供または不完全な状態で、process groupが消えただけの`SAFE_STOP`を返さない
- [x] 自己申告PIDを返さない脱出fixtureが、停止処理の成功条件から除外されない
- [x] 観測不能・残存・停止失敗の結果に応じて、安全停止または`RELEASE_BLOCKER`を返す
- [x] 既存C0のUnit／Integration Testと対象Typecheck／Lintを壊さない
- [x] Credential、利用者データ、ローカル絶対PathをEvidenceへ含めない

## 検証

- [x] Unit Test：観測不完全、既知descendant残存、停止結果のfail-closed判定
- [x] 実macOS Integration Test：PID markerなしのdouble-fork／`setsid()`相当脱出とcleanup
- [x] 変更ModuleのTypecheck、対象Lint、`git diff --check`

## Coordinator Review

Worker-1 attempt-01のReport／Summaryと実差分を確認した。変更は`src/local-runner/process-group.ts`、対象Unit／Integration Test、C0-R1 SummaryのWrite Scope内に限定されている（作業ツリーにあるC2-R1の差分は本Ticketの変更ではない）。`ProcessGroupDescendantObservation`は`COMPLETE`／`INCOMPLETE`／`UNAVAILABLE`を区別し、観測未提供を`UNAVAILABLE`として、Group消滅だけでは`SAFE_STOP`を返さない。既知descendant残存、観測例外、signal／Group観測失敗の既存fail-closed分類も維持されている。

対象Unit 8件、実macOS Integration 4件、依存元05-01のUnit／Integration、path-env回帰、`npm run typecheck:runner`、`npx tsc -p tsconfig.spikes.json --noEmit`、対象Lint、`git diff --check`をCoordinator側で再実行し成功した。PID markerなしdetached fixtureはcleanupまで確認し、Credential・利用者データ・ローカル絶対PathをEvidenceへ含めていないため、C0-R1を`DONE`として受け入れる。

なお、`src/local-runner/resource-limits.ts`等の既存下流呼出しは観測を渡していないため、今回の契約では安全停止成功ではなく`RELEASE_BLOCKER`になり得る。完全観測を実Runner経路へ接続する作業はAWOP-05-08-I1で扱い、親AWOP-05-08の完了条件およびProduction Runnerの有効化条件とは分離する。

## 実装メモ

プロセス一覧の不完全な推測や親Processだけの終了を成功根拠にしない。OSまたはSupervisorによる完全なcontainmentをこのTicketで新規採用できない場合も、未確認を`SAFE_STOP`へ変換しない契約を優先する。実Runnerへの接続とOS境界Capabilityの共通GateはAWOP-05-08-I1で扱う。
