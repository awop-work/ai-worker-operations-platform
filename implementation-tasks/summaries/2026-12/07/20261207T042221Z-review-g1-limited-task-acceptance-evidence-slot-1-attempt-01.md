# review-g1-limited-task-acceptance-evidence 実行Summary

- Task: review-g1-limited-task-acceptance-evidence
- Worker: slot-1
- Attempt: 804e0249-e7c7-4e3e-8cc5-95952a7ccc81
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-07T04:22:21.108Z

## 実行結果

既存証拠の照合は完了した。StagingのRust Control Plane 80a6048と署名・公証済みRunner 0.2.4では仕様チャットの往復を確認しているが、一般TaskとLeaseは発生していない。限定Taskの五つの挙動について、この組み合わせでの実機受入は未成立である。

## 変更Path

- なし

## 検証

- 指定された要件、互換性マトリクス、Ticket、Summaryの読み取り照合: 完了。外部接続、新規試験、ファイル変更は実施していない。

## Findings

- 報告（未検証）: 要件と制限: G1はStagingのRust Control Planeと署名済みRust Runnerで限定Taskの受領、実行直前のLease照会、結果返送、取消し、再接続を確認する計画である（docs/migrations/rust/compatibility-matrix.md:119,133）。ただしAWOP-05-11の受入は試験専用Transportに限定され、通常Runnerの一般Task受領はR11などのRelease Gate未完了によりDISABLEDのままである（implementation-tasks/05-local-runner/tickets/AWOP-05-11-production-task-transport.md:4,89,97）。
- 報告（未検証）: Task受領: Rust Control PlaneとRust RunnerのHTTPクライアントを使うローカルHTTPS・PostgreSQL混在試験では、同一キーの初回ACCEPTEDと再送DUPLICATEが同じExecutionを指した（docs/migrations/rust/compatibility-matrix.md:82-93）。認証済みRunner HTTP入口の別Project間同時受領試験では、一方のみ受理され、敗者に副作用行が残らなかった。試験版38a5020のRust製品処理とMigrationは配布版80a6048と同じと記録されている（implementation-tasks/summaries/tickets/06-task-assignment/AWOP-06-09-R1/20261207T033404Z-coordinator-rust-concurrent-receipt-ci.md:11-28）。これは0.2.4を使ったStaging一般Taskの実機受領ではない。
- 報告（未検証）: Lease照会: Rust Control Planeの受領・配信・Lease照会・結果保存はローカルPostgreSQLで確認され、Staging VPS上の隔離DBでもc81dc98f時点で同じ範囲の試験が通過した（docs/migrations/rust/compatibility-matrix.md:135-137）。80a6048と0.2.4の実Taskでの実行直前照会は未確認である。HeartbeatとLease更新は10秒間隔、Lease更新不能60秒で停止開始という要件も、この記録だけでは実機成立を示さない（requirements/05-local-runner.md:94-98）。
- 報告（未検証）: 結果返送: ローカル混在試験では、Rust同士を含む4構成で同一結果を2回送信し、FAILEDが1件だけ永続化された（docs/migrations/rust/compatibility-matrix.md:84-94）。80a6048と0.2.4の通常起動では仕様チャットの結果SUCCEEDEDを同じ結果IDで1件保存したが、一般TaskとLeaseは発生しておらず、一般Task結果の返送証拠にはならない（implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-21-C14/20261207T041240Z-coordinator-staging-conversation-success.md:11-26）。
- 報告（未検証）: 取消し: ローカルHTTPS混在試験はRust同士を含む4構成で取消しの受け渡しを確認し、TaskはCANCELED、再取得キューは空だった。ただしPRクローズとブランチ削除の結果は合成データである（docs/migrations/rust/compatibility-matrix.md:84-94）。80a6048と0.2.4の一般Task取消しや、切断中取消し後のローカル整理は実機未確認である。要件は旧process groupの消滅確認、stale Resultと再開の拒否、整理完了までのPAUSED維持を含む（requirements/12-acceptance-scenarios.md:97-99）。
- 報告（未検証）: 再接続: ローカル混在試験ではRust同士を含む各構成で旧SessionがCLOSEDとなり、旧Sessionからの取得はHTTP 401だった（docs/migrations/rust/compatibility-matrix.md:84-94）。AWOP-05-11の旧Transport受入では署名済みinstalled Runnerと実TCP/TLS・Next.js Routeを使い、停止後の新Session再接続と拒否系を確認した（implementation-tasks/05-local-runner/tickets/AWOP-05-11-production-task-transport.md:97-101）。0.2.4は既存Runner IDを引き継いでStagingへ接続したが、Task処理後の再接続、安全確認、新Executionによる再開は示されていない（implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-21-C14/20261207T041240Z-coordinator-staging-conversation-success.md:19-26、requirements/12-acceptance-scenarios.md:87-99）。
- 報告（未検証）: 提案: 追加の起票、VM、固定コマンド、新規試験を行わず、上記のローカル試験と既存Transport受入を限定的な証拠として記録し、80a6048・0.2.4による五挙動の実機受入とG1全体の判定は保留する。仕様チャット往復を一般Taskの成功に読み替えず、通常RunnerのDISABLEDおよびRelease Gateを維持する。

## Follow-up

- なし
