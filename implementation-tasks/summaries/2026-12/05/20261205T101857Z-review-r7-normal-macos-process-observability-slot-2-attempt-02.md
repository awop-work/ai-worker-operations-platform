# review-r7-normal-macos-process-observability 実行Summary

- Task: review-r7-normal-macos-process-observability
- Worker: slot-2
- Attempt: c5f82f5c-a175-470d-8d64-7f9d39f7151e
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-05T10:18:57.685Z

## 実行結果

通常の installed Rust 経路では、起動済みプロセスの停止確認に子孫観測を使えないため、停止結果を確定せず initial-analysis lane を停止する。固定 TypeScript pin 84ab9b8 は子孫停止を証明しないまま結果を保存する経路があり、この結果確定と後続解析の扱いが確認できた差分である。

## 変更Path

- なし

## 検証

- 対象ソースと git show 84ab9b8 の読み取り: 実施。テストの再実行、サービス起動、外部接続は行っていない。既存テストの記述を証拠として確認した。

## Findings

- 報告（未検証）: 確認された差分: installed Rust は crates/awop-runner/src/runtime.rs:1184 で observer factory に || None を渡す。bridge と semantic supervisor の停止処理へその値が渡り、Git snapshot も crates/awop-runner/src/analysis/git_snapshot.rs:96 で独立に None を渡す。crates/awop-runner/src/process/supervisor.rs:410 の ProcessGroup::stop はグループへ TERM、必要なら KILL を送って消滅を待つが、子孫観測がなければグループ消滅だけでは SAFE_STOP にせず release blocker とする。
- 報告（未検証）: 利用者への影響: 起動済み bridge または supervisor の停止が確認できない場合、crates/awop-runner/src/analysis/handler.rs:232 と :269 は release blocker を伝播し、runtime/initial_analysis.rs:310 は lane を終了する。結果や draft はその時点で確定通知されず、後続の initial analysis も開始されない。既存の installed_lane_stays_stopped_when_descendants_cannot_be_observed テストは、観測不能な observer を注入して session を失効させ、claim 1 件、結果・draft なし、journal が STARTED のままであることを検証している（runtime/initial_analysis.rs:500、:716-740）。これは通常経路の None と同じ停止判定だが、テスト自体は None を注入していない。
- 報告（未検証）: 固定 TypeScript host の動作: src/runtime/initial-analysis-production-loop.ts は claim 後に dispatch を await し、ループの AbortSignal を実行中の analysis へ渡さない。src/initial-analysis/runner.ts:749-758 は analyzer の完了を待って session を再確認し、失効なら SAFE_STOPPED/RESULT_UNCERTAIN、analyzer が例外なら SAFE_STOPPED/ANALYSIS_FAILED を生成する。semantic supervisor については :795-804 で完了を待ち、実行または事後の session 確認が例外になれば ANALYSIS_FAILED とする。
- 報告（未検証）: 固定 TypeScript semantic supervisor の src/initial-analysis/semantic-supervisor.ts:24-44 は detached child を起動し、90 秒 timeout で process group に SIGKILL を試みた直後に reject する。session 失効を受けた停止、グループ消滅の待機、逃脱した子孫の観測はこの経路にない。したがって、その SAFE_STOPPED は起動済み子孫の停止証明を意味しない。src/security/process-group.ts の観測付き stop API が存在すること自体は、この supervisor がそれを使用した証拠にならない。
- 報告（未検証）: 固定 TypeScript の保存タイミング: src/initial-analysis/runner.ts:869-880 では produce の返した結果を journal に保存する。draft 送信失敗でも RESULT_UNCERTAIN を返し（:807-827）、受領済み操作に保存結果がない場合は RESULT_UNCERTAIN を recordResult する（:885-895）。そのため、結果保存は必ずしも子孫停止の証明を待たない。Rust は確認済み ProcessStopped の場合にのみ RESULT_UNCERTAIN を保存し、観測不能な停止では保存を確定しない（crates/awop-runner/src/analysis/transport.rs:103-109）。
- 報告（未検証）: 未証明の安全・release 条件: Rust の停止要求やグループ消滅だけでは、グループ外へ逃れた子孫が存在しないことは証明できない。また、このレビュー対象と既存テストの記述だけでは、通常の macOS installed 実機での子孫観測や安全な release の成立は確認できない。固定 TypeScript analyzer 内部の全 subprocess 経路についても、指定された read scope の証拠だけから停止能力を断定しない。

## Follow-up

- なし
