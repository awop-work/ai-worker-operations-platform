# review-g1-ts-analysis-stop-compatibility 実行Summary

- Task: review-g1-ts-analysis-stop-compatibility
- Worker: slot-1
- Attempt: 66840480-26ab-4b48-8820-4978c37127dd
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-08T02:29:58.255Z

## 実行結果

固定コミット84ab9b8では、通常Runnerから初期解析Supervisorを起動する配線と、保存済み結果のJournal再送は確認できた。一方、Codexの提案実行中に切断を検知してプロセスを停止し、その停止結果を新Sessionへ返す一続きの機能は確認できない。G1と第2フェーズの正式な受入境界は、指定された資料だけでは確定できない。

## 変更Path

- なし

## 検証

- git show 84ab9b8:<指定されたRunnerのソースおよびテスト>: 固定コミットの対象ファイルを読み取り専用で照合した。テストやCodexは実行していない。
- 指定されたC26 Ticket、要件、Coordinator Summaryの読み取り: 初期解析の要件と既存検証の記述を確認した。G1と第2フェーズの正式な境界を定義する資料は指定範囲内で確認できなかった。

## Findings

- 報告（未検証）: 【通常起動】src/runtime/remote-cancel-production-host.ts:1250では、設定済みProviderがある場合にOwnerとRunnerの条件を確認してSupervisorを組み立てる。同:1736とsrc/runtime/initial-analysis-production-loop.ts:51は現在Sessionでclaimし、初期解析ingressへdispatchする。src/runtime/main.ts:735がそのingressへの配線を提供する。
- 報告（未検証）: 【切断時の停止】src/initial-analysis/semantic-supervisor.ts:17と:21のpropose／launch入力には停止signalがなく、src/initial-analysis/runner.ts:795はSupervisorの完了をawaitしてからSessionを照合する。production loopのAbortSignalも実行中のdispatchには渡されない。したがって、切断を契機に実行中Codexを停止する配線は確認できない。
- 報告（未検証）: 【タイムアウト】src/initial-analysis/semantic-supervisor.ts:23は独立process groupで起動し、90秒後にSIGKILLを試みて即座にrejectする。送信失敗は握りつぶされ、終了や子孫の消滅は確認しない。src/security/process-group.ts:655に存在する観測付き停止処理は、このSupervisorのlaunchから使われていない。90秒の強制終了試行は、切断時の安全な停止確認とは別である。
- 報告（未検証）: 【旧Sessionの結果確定と再送】src/initial-analysis/runner.ts:795ではSupervisorの成功後にSessionが変わっていれば例外をANALYSIS_FAILEDへ変換する。Supervisor自体が失敗またはタイムアウトした場合も同じreasonになる。結果は同:869のJournal実行を経て、同:908で旧Sessionからの送信を拒否する。同一Bindingの再受領時には同:898以降が保存結果を現在Sessionで再送する構造だが、新Sessionへの自動配信や実Codex停止の証明ではない。
- 報告（未検証）: 【試験の範囲】tests/unit/initial-analysis/runner.test.ts:628は待機させた合成Analyzerの途中でSessionを変更し、Analyzerを解放した後にRESULT_UNCERTAINを新Sessionで再送することを確認する。同:379と:606は完了済み結果や送信失敗後のJournal再送を確認する。tests/unit/awop-09-19-c26-initial-analysis-production-loop.test.ts:54はdispatch前のclaimを破棄する試験である。指定されたIntegration Testは実Git解析とinstalled compositionを扱うが、実Codexの切断停止を通す証拠ではない。
- 報告（未検証）: 【既存実行記録】指定Coordinator Summaryは実Codexを使った正常系とHTTP経由の草案保存を報告する一方、署名済みRunnerの初期解析と停止結果のStaging通知をFollow-upとして残している。requirements/09-interface-and-artifacts.md:103は進捗報告の途絶だけで停止や失敗を断定しないことを求める。

## Follow-up

- G1と第2フェーズの正式な受入条件または該当設計資料を提示してほしい。今回の証拠は、旧TSの再送機構をG1の互換性根拠として評価する材料にはなるが、実Codexの切断停止と新Sessionへの停止結果通知が既存の一続きの機能だったとは示さない。
