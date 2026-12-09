# review-g1-initial-analysis-live-input-phase 実行Summary

- Task: review-g1-initial-analysis-live-input-phase
- Worker: slot-2
- Attempt: f6d8bb88-53d2-4e74-9094-1e9184166824
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-08T01:08:51.383Z

## 実行結果

Runner 70cb1faの初期解析はTaskHostと独立して起動できる。ただし、記録されたawop-demoの固定対象は未解決呼び出し19件によりCodexの意味提案へ進まず、既存予約も消費済みである。実行中停止と再接続の確認には、意味提案を開始できる対象と有効な初期解析の入力が必要。

## 変更Path

- なし

## 検証

- 固定コミット70cb1faの指定Runnerソースと、指定された要件・作業ツリー上の既存Summaryを読み取り照合: 完了。実行試験、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 観察: Runner 70cb1faのcrates/awop-runner/src/runtime.rs:715はTaskHostを準備できない場合もanalysisをserve_innerへ渡す。同:829で設定済みProviderからSupervisorを構成し、同:1239でanalysisとJournalがあればTaskHostの有無にかかわらず初期解析laneを起動する。一般Taskの通常実行がDISABLEDであることは初期解析laneの無効化を意味しない。根拠: docs/migrations/rust/compatibility-matrix.md:195。
- 報告（未検証）: 観察: crates/awop-runner/src/runtime/initial_analysis.rs:227では未解決の初回認可またはINITIAL_ANALYSISのSTARTED記録があると、新たなclaimより前に受領を止める。claim後もSession、復元世代、期限、登録とbinding所有者を確認する。停止未確認などでは同:348で以降の解析を止める。
- 報告（未検証）: 観察: crates/awop-runner/src/analysis/handler.rs:248は静的解析後に草案を構成し、Supervisorがある場合に意味提案を求める。initial_impact.rs:52、:82ではunconfirmedItemsが空でない場合、または存在するcodeGraphのunresolvedCallsが0でない場合に、Codexのinvokeより前にANALYSIS_FAILEDを返す。これは解析予約の受領前の拒否ではない。
- 報告（未検証）: 観察: 既存の20261207T145900Z-coordinator-staging-cli-availability-026.mdは、固定Demo 504a6944の未解決呼び出し19件、予約の消費、割当REVOKED、進捗FAILED、ANALYSIS_FAILED、ローカルSAFE_STOPPED・NOTIFIEDを記録する。実機ログの理由は共通コードまでであり、19件が当該失敗の直接原因だったと実機ログだけからは確定できない。Codex実行中の観測と停止は行われていない。
- 報告（未検証）: 観察: 20261208T002003Z-coordinator-current-staging-cli-notification.mdの記録時点ではRunner 0.2.6とControl Plane ecd2b5c7で現セッションのCodex AVAILABLEが保存され、既存初期解析1件はREVOKED／ANALYSIS_FAILEDのままだった。AVAILABLEはProviderの実行中停止を検証できる入力や新たな予約の存在を示さない。
- 報告（未検証）: 観察: 20261207T075442Z-coordinator-supervised-analysis-http-and-release-inputs.mdは、未解決呼び出し0件の既存合成Git、実Codex、合成モデル応答を使い、提案の保存まで到達した局所結果を記録する。署名済みRunnerとStagingでの実行中停止の証拠ではない。
- 報告（未検証）: 提案: 実行中停止の対象には、固定Commitからの静的解析を通過し、unconfirmedItemsが空、codeGraphがある場合は未解決呼び出し0件で、Codexによる意味提案が開始される解析対象が必要。既存要件requirements/08-maps.md:74、:134、:136に従い、登録済みRepositoryと基準Branch、Project Adminによる開始、固定Commitを確認する。停止・再接続の判断には対象プロセスと子孫の停止、同じ依頼・復元世代・結果の相関を照合する。
- 報告（未検証）: 未解決: 記録後のStagingの実状態、有効な再実行入力、同一Demoの別Commitや別対象が条件を満たすか、署名済みRunnerでCodex実行中に停止して再接続後に結果を照合できるかは未確認。既存結果とRunner側Journalの相関を確認し、停止または結果が不明なら保留を維持する。記録済みの固定Demoと消費済み予約をそのまま再実行可能とは判断できない。

## Follow-up

- なし
