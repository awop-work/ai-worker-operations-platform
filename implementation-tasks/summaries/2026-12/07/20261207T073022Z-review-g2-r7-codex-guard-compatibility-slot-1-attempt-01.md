# review-g2-r7-codex-guard-compatibility 実行Summary

- Task: review-g2-r7-codex-guard-compatibility
- Worker: slot-1
- Attempt: 62158834-6d48-4240-b7ab-5f28ae8470b5
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-07T07:30:22.862Z

## 実行結果

既存の子プロセス生成制限をR7のCodex初期解析Supervisorだけに適用すれば、Supervisor自身が子プロセスを必要とする処理は失敗し得る。実Codex試験で確認されたのはApp Serverの初期化と安全停止までであり、初期解析の正常完了や解析途中の取消しとの互換性は未確認である。

## 変更Path

- なし

## 検証

- 指定されたソース、Ticket、試験Summary、対応要件の読み取り: 静的に照合した。制約に従い試験や実装は実行していない。

## Findings

- 報告（未検証）: 【確認事実】Ticket C26は、同一analysisBindingIdの重複実行防止、完了結果の再送、異なるPayloadや古いSession／Restore Generationの拒否を要求する。requirements/08-maps.mdの13.7〜13.8はRepository単位の読み取り専用解析とBaselineへの直接反映を伴わないDraft提出を定める。根拠: implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-19-C26-initial-analysis-runner-delivery.md、requirements/08-maps.md。
- 報告（未検証）: 【確認事実】現行Rust経路では、Git等によるDraft作成後、設定されたSupervisorがCodexを呼び、検証済み提案をDraftに追加する。SupervisorはRepository本文を直接受け取らず、選択されたCode Graph・ファイルのメタデータと相関traceを受け取る。入力は256 KiB以下、未確定項目や未解決呼出しがあれば失敗し、出力はnonceを含むtraceと提案の検証を通る必要がある。根拠: crates/awop-runner/src/analysis/handler.rs:250、crates/awop-runner/src/analysis/initial_impact.rs:40。
- 報告（未検証）: 【確認事実】Supervisorは一時ディレクトリでCodexのSupervision workflowを起動し、stdinにJSON、結果ファイルに最終メッセージを受ける。--skip-git-repo-checkを追加し、環境は明示的なPATH、NODE_ENV、LC_ALL、指定HOMEに限定される。90秒期限、標準出力上限、結果ファイルのサイズ・リンク・変更検査がある。正確なSupervision用argvの全体は指定読取範囲の呼出先実装だけでは確定できない。根拠: crates/awop-runner/src/analysis/initial_impact.rs:148、crates/awop-runner/src/cli_adapters/process_io.rs:225、crates/awop-runner/src/cli_adapters/mod.rs:632。
- 報告（未検証）: 【確認事実】現在のR7起動はLaunch::Observedで、macOSの起動前監視によりforkを観測する。既存のLaunch::Identityは非rootに限定し、子側のRLIMIT_NPROCのsoft／hardを0に設定・再確認して、成功した起動に子生成不能の証拠を付与する。R7だけを切り替える場合、Git snapshotや他のCLIの起動方針は変わらない一方、Codexの子生成を伴う機能全般が影響候補となる。個々のCodex内部機能が子を必要とするかは、この証拠だけでは特定できない。根拠: crates/awop-runner/src/cli_adapters/process_io.rs:175、crates/awop-runner/src/process/supervisor.rs:120、crates/awop-runner/src/process/launch_observation.rs:1。
- 報告（未検証）: 【確認事実】停止時は所有グループの観測と回収を行い、必要に応じSIGTERM後2秒、SIGKILL後2秒待つ。観測失敗、権限拒否や停止未確認は安全停止を証明しない。子生成不能の証拠がある場合は子孫観測への依存が変わるが、親・グループの停止と回収は引き続き必要である。停止未確認はRELEASE_BLOCKERとなり、後続解析を停止する。起動前認可の停止未確認では認可中Journalが残り、再起動時にも新規claimを防ぐ。根拠: crates/awop-runner/src/process/supervisor.rs:410、crates/awop-runner/src/analysis/handler.rs:104、crates/awop-runner/src/runtime/initial_analysis.rs:228。
- 報告（未検証）: 【確認事実】正常終了経路ではprocess_ioがdescendants_stoppedを返すが、initial_impact.rsの成功分岐は終了コード成功を見て結果ファイルを読む。したがって、既存の監視付きApp Server停止試験だけから、実際のCodex解析の正常終了後に子孫が残らないことや、制限導入後に有効なDraftが生成されることは結論できない。根拠: crates/awop-runner/src/cli_adapters/process_io.rs:385、crates/awop-runner/src/analysis/initial_impact.rs:202。
- 報告（未検証）: 【確認事実】通信上の即時再試行はDraftまたはstatusがRECEIVEDのResultに限り、Unavailable／TimeoutかつSessionが有効な場合に1回行う。停止未確認、結果不確実、Journal異常ではlaneを終了する。Ticketは再起動・送信失敗後の重複解析防止と結果照合を要求するが、その全Journal分岐の実装は指定範囲外のため詳細を断定しない。根拠: crates/awop-runner/src/runtime/initial_analysis.rs:188、crates/awop-runner/src/runtime/initial_analysis.rs:348。
- 報告（未検証）: 【既存試験】Codex 0.174.0の監視付きApp Server試験では子生成を観測し、停止完了を確定できずRELEASE_BLOCKERとなった。別の制限付き試験では初期化応答と親の終了・回収後にSAFE_STOPを確認した。別のcodex exec試験は管理設定同期エラーでモデル要求0件であり、正常解析の証拠ではない。根拠: implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-19-C26/20261207T072338Z-coordinator-codex-fork-guard-verification.md。
- 報告（未検証）: 【提案する検証】承認済みの試験環境で、対応するRunner／Project／Repository／Sessionと基準Commitを持ち、未確定項目・未解決呼出しがなく意味を裏付けるCode Graphを生成できる試験用Repositoryを入力する。R7の実際のcodex execに制限を適用して、メタデータ入力、成功終了、trace一致、妥当なFEATURE／IMPLEMENTS提案、Draft提出と結果通知まで確認する。起動・初期化成功だけは合格に含めない。
- 報告（未検証）: 【提案する検証】同じ条件でSupervisor実行中の取消しを確認し、親・グループの終了と回収、SAFE_STOPの成立、部分Draftの不提出、Journalと再起動後の通知・同一Binding再送時の重複実行防止を照合する。停止証拠が得られない場合はRELEASE_BLOCKERとし、再実行や成功を確定しない。管理設定同期がモデル要求に到達しない場合、正常解析と途中停止の互換性は保留する。

## Follow-up

- なし
