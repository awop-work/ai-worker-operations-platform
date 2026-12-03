# audit-runner-execution-host-groups-dec02 実行Summary

- Task: audit-runner-execution-host-groups-dec02
- Worker: slot-2
- Attempt: 4c8445d7-7508-4190-a182-0a63895732cd
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T08:10:02.616Z

## 実行結果

旧Runner 84ab9b8と配布Rust Runner f25d5bcを、指定された9ソースと既存比較資料の範囲で照合した。旧通常起動はRunner Task ingressから実行境界へ接続する。配布版の通常起動で実行ホストが渡されず受領・再開要求前に止まる差は既出であり、各ソースの欠落として重複計上していない。内部処理には対応箇所と限定的な実測があるが、実機でのプロセス終了・資源解放および実行中の所有者設定更新を含む権限取消しの同等性は確定できていない。

## 変更Path

- なし

## 検証

- 固定コミットのソースと既存比較資料の読取: ビルド、テスト、環境作成、外部接続は実施していない。現在の作業ツリーには既存差分があるため、実装の判定は固定コミットを基準とした。gitは一時キャッシュ作成に失敗する警告を出したが、固定コミットの読取は成功した。
- execution-slots-queue.ts: 旧RunnerExecutionSlotsQueueは通常ホストから重い処理とスキャン枠を管理する。配布側はcrates/awop-runner/src/execution/slots.rsとruntime/execution.rsに対応処理がある。既存のexecution-slot-comparisons.tsvでは開始順、終了値、重複受付、受付終了の120条件が一致。Rustはスキャン待機前にも認可を確認するため、製品経路で到達可能な認可変更条件は未確定。
- task-execution-contract.ts: 旧版は実行結果、VM保持資源、解放証拠を定義し、VM境界と実行処理が利用する。配布側にはexecution/lifecycle.rsとruntime/execution.rsに所有・結果処理がある。source-behavior-index.tsvとrunner-route-wiring.mdによると旧親CLI試験の停止結果は試験用関数由来であり、実プロセス終了と資源解放の同等性を示さない。
- task-execution-gate-capabilities.ts: 旧版はtask-execution.tsから受付可否、実行枠、停止・資源ゲート、所有者方針を解決する。配布側のruntime/installed_vm_task.rsには資源検査とホスト構成がある。source-behavior-index.tsvは部分照合であり、各ゲートの全条件と所有者方針更新の対応は未確定。
- task-execution-input.ts: 旧parseTaskInputは通常ingressからtask-execution.tsを経由して呼ばれ、実行入力を検査する。配布側はexecution/ingress.rsとruntime/installed_vm_task.rsに入力処理がある。source-behavior-index.tsvと旧tests/unit/awop-09-22-d0-runner-worker-events.test.tsに部分的な証拠があるが、全入力の同等性は未実測。
- task-execution-process.ts: 旧版はプロセス開始、結果取得、停止、子・プロセスグループ終了を扱い、解放証拠も確認する。配布側にはexecution/vm_fixture.rs、execution/lifecycle.rs、runtime/installed_vm_task.rsにVM実行・結果処理がある。historical-module-paths.tsvは旧結合試験を参照するが、配布通常起動から実プロセス停止と全資源の解放までを比較した実測は確認できない。
- task-execution-provider-permission-input.ts: 旧版はgate-preparationから権限入力の準備、現在値照会、スナップショット照合を行う。配布側execution/ingress.rsには旧権限値のダイジェスト互換処理があるが、それだけでは同じ権限判定を証明できない。source-behavior-index.tsvは部分照合で、入力と設定変更の条件別実測は未確認。
- task-execution-provider-permission-revocation.ts: 旧版は実行中の権限を監視し、task-execution.tsは安全停止と子・グループ終了を確認後、取消しの状態更新を試みる。固定Rust側のexecution・runtime・securityで同名機構は確認できず、device credential取消しや所有権喪失の処理だけでは同等と判断できない。旧通常構成での監視・状態更新の接続と配布版の対応条件は未確定。
- task-execution-scope-input.ts: 旧版はtask-execution-input.tsからタスク識別子と実行スコープを解析する。配布側execution/ingress.rsは命令とスコープの識別子を結び付ける。source-behavior-index.tsvに対応箇所があるが、不正入力や旧データの全条件比較は確認できない。
- task-execution.ts: 旧createTaskExecutionBoundaryは準備、重い処理の受付、実行、停止、解放と権限取消し後の状態更新を統合する。配布側にはexecution/lifecycle.rs、execution/vm_fixture.rs、runtime/installed_vm_task.rsがある。runner-recovery-and-worker-events.mdの既存比較ではWorkerイベント22入力の採否が一致したが、通常構成からのイベント通知取得と実行完了までの同等性は確定していない。

## Findings

- 報告（未検証）: 既出の通常起動差: docs/migrations/rust/2026-11-30-parity/findings.mdは、配布Runnerが実行ホストを渡さず、タスク受領・再開要求を送信前に停止すると記録している。
- 報告（未検証）: Workerイベントの配線差: docs/migrations/rust/2026-11-30-parity/runner-recovery-and-worker-events.mdでは、旧結合試験で部分結果と判断依頼の通知・記録を確認した一方、配布Rustの実行ホストからイベントを取り出す呼出元を確認できなかった。旧通常構成のAI CLIが実際にこれらを発行したかは未確認であり、利用者向け回帰の範囲は確定していない。

## Follow-up

- 実行ホストを接続した条件で、実プロセスの停止、子・グループ終了、VM保持資源の解放を旧版と配布版で比較する。
- 旧通常構成における所有者のプロバイダ権限設定更新から取消し監視、安全停止、状態更新までの接続を確認し、同じ条件の配布版経路を比較する。
- スキャン枠の待機前後で認可が変わる場合と、実行入力・スコープの不正値や旧データについて、製品経路で到達可能な条件を比較する。
