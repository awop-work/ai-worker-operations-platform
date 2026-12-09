# review-r7-initial-analysis-stop-proof 実行Summary

- Task: review-r7-initial-analysis-stop-proof
- Worker: slot-1
- Attempt: b44aa5cc-2432-43b3-95a8-403411a92157
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-04T17:15:30.442Z

## 実行結果

調査した作業ツリーでは、installed Runner の中断された STARTED 操作に対し、全所有プロセスの停止証拠を RESULT_UNCERTAIN 分岐へ渡す実装はない。同一インスタンス内で検証済みの停止を保持して再利用するのが最小の改善だが、新規 Runner プロセスでの復旧には永続的な証拠が別途必要になる。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: Runner の基準 commit は 1699715a3367d5f2b5e7314d115b98911a1da718。調査対象を含む未コミット差分があるため、所見はこの commit 単体ではなく提示された作業ツリーに対するもの。
- git rev-parse HEAD; git status --short -- requirements/05-local-runner.md requirements/08-maps.md: 仕様リポジトリの基準 commit は 1b4d7967a89e55a57ed8a07c58ef19822430d8a9。指定した要件ファイルに未コミット差分は表示されなかった。
- 指定 read scope のソースと要件を読み取り専用で照合: テスト、サービス再起動、外部接続、ファイル変更は行っていない。実際の稼働プロセスや配布済みバイナリの状態は確認していない。

## Findings

- 報告（未検証）: 観測事実: crates/awop-runner/src/analysis/transport.rs:94-120 は STARTED を記録し、重複受領時に interrupted_effect_stopped が真の場合だけ SAFE_STOPPED / RESULT_UNCERTAIN を永続化する。偽なら Uncertain とし、解析を再実行しない。handler.rs:32-34 の既定値は false で、runtime/initial_analysis_mailbox.rs:72-84 の installed Mailbox はこれを実装していない。
- 報告（未検証）: 観測事実: runtime/initial_analysis.rs:229-300 では blocking worker の結果を待ち、ReleaseBlocker または Uncertain なら lane を終了する。mailbox.rs:121-135,214-241 は lane の終了時に cancellation を設定し、通常の評価経路では worker 完了を待つ。duration は配送待ちの上限であり、解析全体を強制終了するタイマーではない。lane 終了後に再利用できる停止証拠の保存先は、この経路にはない。
- 報告（未検証）: 観測事実: runtime.rs:1179-1190 の実運用 lane は descendant observer に None を渡す。analysis/git_snapshot.rs:83-125 の Git 読み取りも None を渡す。process/supervisor.rs:410-455,514-565 では停止処理中の観測が得られなければ ReleaseBlocker になるため、停止シグナルや leader の消滅だけを全子孫の安全停止と判定できない。停止結果は呼び出し内の値で、journal の STARTED に保存されない。
- 報告（未検証）: 観測事実: process/supervisor.rs:91-97,305-343,379-386 は所有 Child と未 reap の leader で group identity を保ち、reap 後の再利用された PID にシグナルを送らない。新規 Runner 起動時にはこの Child handle と観測状態は復元されない。保存 PID の不在、または同じ PID の存在だけでは以前の所有プロセスの停止を証明できない。
- 報告（未検証）: 観測事実: process_io.rs:198-202 は cancellation 確認後に spawn するため、その間にも子作成が進み得る。停止証拠を記録するには、spawn 不能になったことと、進行中の spawn および全所有処理が終了したことを同じ所有境界で確認する必要がある。通常終了経路の group 観測や stop の SafeStop が、必要な範囲の全子孫を証明するかも個別に検証が必要。
- 報告（未検証）: 観測事実: journal.rs:117-138,475-492 は binding=true の重複で session ID の変更を許す一方、execution ID、restore generation、payload digest と task identity を照合する。analysis/handler.rs:84-127,246-247 は既存の認可、期限、現在 session と binding を要求する。再接続の停止証拠もこれらの確認を迂回できない。requirements/05-local-runner.md:119-125 は再接続後の安全確認を要求し、requirements/08-maps.md:74 は初期分析の固定 commit と静的解析の範囲を定める。
- 報告（未検証）: 提案: 既存の ownership と単一 worker を利用し、操作 identity・payload digest・restore generation に結び付けた quiescent 状態を lane より長寿命の同一 Runner インスタンス内で保持する。worker が新規 spawn できず、進行中の作成がなく、全所有処理の終了を権威ある観測で確認した後だけ証拠を確定する。現在の認可と journal 照合を通った重複だけに Output::interrupted_effect_stopped を真とし、既存の RESULT_UNCERTAIN 永続化・配送を使う。ReleaseBlocker、観測不完全、未完了 worker は証拠なしのまま拒否する。
- 報告（未検証）: 提案: 確認すべきケースは、正常に停止済みの中断後の同一インスタンス再受領、cancel と spawn の競合、複数の逐次 Git 処理と analyzer の停止、観測なし・不完全・生存子孫、PID 再利用、session 変更・期限切れ・digest または generation 不一致、結果永続化後の配送失敗と replay、worker または lane の異常終了。既存の認可と停止拒否が維持されることを確認する。
- 報告（未検証）: 未解決: 新規 Runner プロセスでの STARTED 復旧は上記のメモリ保持では対応できない。永続的な停止証拠を導入しても、spawn と証拠記録の間や停止確認と永続化の間のクラッシュを安全に扱う設計が必要であり、単に PID を保存して再照合する方法は不十分。証拠がない既存 STARTED や証拠確定前のクラッシュは、停止不明として引き続き拒否する。
- 報告（未検証）: 未解決: installed 経路に完全な descendant observation が実際に提供されていないため、停止済み証拠を保持するだけでは cancellation 中の多くのケースは解決しない。安全な既存観測を利用できるか、全子孫の範囲を証明できるかは追加設計・検証が必要。

## Follow-up

- なし
