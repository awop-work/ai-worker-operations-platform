# review-r7-production-stop-proof 実行Summary

- Task: review-r7-production-stop-proof
- Worker: slot-1
- Attempt: 17577fe0-75d9-4301-8e17-5b3a10b2e9ff
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T06:11:24.423Z

## 実行結果

読み取り専用レビューを実施。現在の通常起動経路では中断した解析プロセスの停止を肯定できず、パッチの確認済み停止結果を本番で生成する経路がない。再起動後の所有権と停止証明、および新Sessionへの結果再送の設計境界が未解決。対象RunnerのHEADは1699715a3367d5f2b5e7314d115b98911a1da718で、レビュー対象はその上の未コミット差分と未追跡のinitial_impact.rs。

## 変更Path

- なし

## 検証

- 指定されたRunner範囲のgit status、git diff、現行ソースおよび指定要件の読み取り: 実施。ビルド、テスト、ユーザーワークロード、外部接続は実行していない。

## Findings

- 報告（未検証）: 【P1・確認事実】通常のinstalled Runnerはinitial_analysis::runへ停止観測器として常にNoneを渡す（runner: crates/awop-runner/src/runtime.rs:1183）。ブリッジと任意のCodex Supervisorはその値を受け取り、process_ioの停止経路へ渡す（runner: crates/awop-runner/src/analysis/handler.rs:213、:251、crates/awop-runner/src/analysis/initial_impact.rs:147）。Gitはさらに独立してSystemRead内で常にNoneを渡すため、起動側だけを接続してもGitの停止証明は得られない（runner: crates/awop-runner/src/analysis/git_snapshot.rs:83）。いずれも停止が必要になった場合、通常経路では観測不能がReleaseBlockerとなり、laneは終了する（runner: crates/awop-runner/src/process/supervisor.rs:540、crates/awop-runner/src/runtime/initial_analysis.rs:302）。
- 報告（未検証）: 【確認事実】macOSのProcessGroupはsetsidで開始し、未回収の子を使って所有groupのIDを保持し、leaderの終了とgroup内の他メンバーを観測する。TERM後、必要ならKILL後にgroupの消滅を待つ。既にgroupが終了していてもAfterStopの子孫観測を要求し、観測不能・不完全・失敗や記録済みPIDの生存はblockerとなる（runner: crates/awop-runner/src/process/supervisor.rs:112、:305、:379、:410、:514）。group観測は別groupへ離脱または再親化した未知の子孫の不在を証明しない。観測は停止後の各段階であり、開始時からの完全な所有履歴を供給する実装は指定範囲で確認できない。既に回収済みの所有handleやcold restart後にPIDだけから安全な所有権を再構成する仕組みも確認できない。
- 報告（未検証）: 【確認事実】成功例のinstalled_lane_replays_confirmed_stop_after_failed_ackはNoDescendantsが常にComplete([])を返す注入テストであり、実際の子孫発見を示さない（runner: crates/awop-runner/src/runtime/initial_analysis.rs:449、:471、:607）。resource_probeのFixedObserverも空の完全集合を返す固定fixtureであり、実運用の観測器として流用できる証拠ではない（runner: crates/awop-runner/src/security/resource_probe.rs:148）。NativeHostのStopClockはUnavailableを返す（runner: crates/awop-runner/src/security/vm_native_host.rs:96）。
- 報告（未検証）: 【P1・確認事実】Rustの変更は、新規実行中にProcessStoppedが返った場合だけRESULT_UNCERTAINを永続化し、StaleSessionを返す。一方、既存STARTEDのDuplicateは常にUncertainで、従来の停止証明注入口も削除されている（runner: crates/awop-runner/src/analysis/transport.rs:91）。したがってクラッシュや停止未確認で残ったSTARTEDはcold restart後も結果に収束せず、再解析は防ぐが復旧経路を持たない。C26は再起動をまたぐ重複防止と結果照合を要求する（spec: implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-19-C26-initial-analysis-runner-delivery.md:38、:49）。
- 報告（未検証）: 【P1・確認事実】確認済み停止で保存されたRESULT_UNCERTAINは、Journalの旧sessionIdと異なるSessionでは再送を拒否する（runner: crates/awop-runner/src/analysis/transport.rs:116）。実際の再接続・再起動ではSession IDが新規発行されるため、停止がSession喪失によって起きた場合、同一Sessionを復元する注入テストの成功は通常の復旧を示さない。現行Sessionとrestore generationの検証を維持しつつ、旧操作の安全な結果照合・再送をどう認可するかが必要（spec: requirements/05-local-runner.md:121、:143、C26 ticket:50）。
- 報告（未検証）: 【比較】旧TypeScriptはSession不一致などをSAFE_STOPPED／RESULT_UNCERTAINにし、結果のない受領済み記録も同じ結果としてJournalへ記録する。Draft送信失敗時はDraftを保持したRESULT_UNCERTAINを保存し、再送時にはDraftを先に再送する（runner: src/initial-analysis/runner.ts:687、:809、:885、:908）。この旧動作自体は所有プロセスの停止証明ではない。RustはDraftを送信前に結果とともに保存し、送信失敗時は保存済みDraftと結果を再送する一方、停止確認済みの中断ではDraftなしのRESULT_UNCERTAINを保存する（runner: crates/awop-runner/src/analysis/transport.rs:96、:151）。意味の違いを明示し、Draft受領不明とプロセス停止不明を混同せず確認する必要がある。
- 報告（未検証）: 【提案・設計境界】最小限の本番変更は、Git・ブリッジ・Supervisorそれぞれに実所有プロセスに結び付いた停止証明を接続し、観測不能時は引き続きblockerとすること。現状のフェーズ後観測だけでは、離脱・再親化済み子孫やcold restart後の完全性を証明できないため、開始時からの所有追跡または持続的な隔離境界と、失われた所有権を安全に回復できない場合の運用上の解決方法を先に決める必要がある。空集合やPID不在だけを停止成功として扱わない。
- 報告（未検証）: 【提案・一括macOS局所検証】既存の通常installed構成と制御可能なローカルfixtureを使い、Git、ブリッジ、Supervisorの各段階で中断する。正常終了済み、TERM内停止、KILLを要するgroup、同group生存子、別groupへ離脱・再親化した子、観測失敗、所有handle喪失とcold restartを確認する。各ケースで実際の所有証拠とblockerを確認し、同一Commandの重複実行防止、Draft送信応答紛失、結果応答紛失、Session交代・restore generation変更時の再送可否をJournalと送信内容で照合する。現在は本番の完全な子孫観測・再起動後証明の根拠がないため、肯定的な停止結果を期待する試験計画は設計解決後に確定する。

## Follow-up

- 開始時から終了・再起動までの所有証拠と、旧Sessionの保存済み結果を現行Sessionで照合する認可境界を決定する。
