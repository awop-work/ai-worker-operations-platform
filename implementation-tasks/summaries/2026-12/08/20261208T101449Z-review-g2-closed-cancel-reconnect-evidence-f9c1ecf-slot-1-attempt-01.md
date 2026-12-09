# review-g2-closed-cancel-reconnect-evidence-f9c1ecf 実行Summary

- Task: review-g2-closed-cancel-reconnect-evidence-f9c1ecf
- Worker: slot-1
- Attempt: 602f599b-872b-4d76-b0fa-8fa208c4b034
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T10:14:49.788Z

## 実行結果

指定範囲の調査では、旧セッションに残った Cancel の durable row を、再接続後の cleanup 証拠によって acknowledge または recover する既存 consumer は確認できなかった。Runner のローカル記録と Control Plane の availability 判定は存在するが、旧 row を処理する十分な証拠として接続されていない。実データと Coordinator の fixture は独立に検証していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD HEAD^{tree}; git status --short（各リポジトリで読み取り）: Control Plane の指定 checkout は HEAD 3b8ce9681b0e376e10e9998071073d170d0bdc92、tree ce546746cb9762a0b8bcbb5063664283bc2466f5 で、status は clean。Runner は HEAD 1699715a3367d5f2b5e7314d115b98911a1da718、tree aa929b8b532fd2f7fbd029c639f86ccbce7ec34b で、作業ツリーに多数の変更がある。
- 対象 source と要件の読み取り: テスト、実装、外部接続は行っていない。Coordinator が報告した fixture の結果は提供された事実として扱い、独立には再現していない。

## Findings

- 報告（未検証）: 要件上の事実: requirements/07-conflict-and-gates.md:358 では、再接続後に旧 process group の終了と消滅、stale result と再開の拒否、Worktree の破棄対象記録を確認するまで新しい Task を受領できない。完了確認前は AVAILABLE にできない。
- 報告（未検証）: Control Plane source: crates/awop-control-plane/src/cancel_safety_outbox.rs:73 は Cancel の対象を current generation、同一 execution・session、解放済み claim・lease 等に結び付ける。同ファイル:151 では、その元 session が CONNECTED かつ未 close の場合に限り STOP を保存し、元 safety row を acknowledge する。閉じた session の row は残す。
- 報告（未検証）: Control Plane source: crates/awop-control-plane/src/runner_task_command_claim.rs:99 は STOP の claim を execution と command の両方が現在の要求 session・generation に一致するものに限定する。crates/awop-control-plane/src/runner_task_stop_results.rs:135 は結果を同一 session の SENT／ACKNOWLEDGED command に結び付け、:149 では Cancel の結果受理に CANCELING 等を要求する。したがって、新しい session の STOP やその結果だけでは旧 session の row の処理証拠にならない。
- 報告（未検証）: Runner 作業ツリー source: crates/awop-runner/src/recovery/reconnect.rs:149 は現在の認証済み session と以前の Runner・Task scope を照合する。crates/awop-runner/src/recovery/installed_cleanup.rs:101 は checkpoint checksum、Task、execution、Runner、旧 session、generation に結び付く PAUSED、FAILED または DISCARD_PENDING のローカル記録を atomic write する。:134 では旧 process の停止を観測し、:145 で Git scope を確認して破棄対象を記録する。この記録はローカル証拠であり、旧 Control Plane safety row の command／operation identity や server receipt を含まない。
- 報告（未検証）: Runner 作業ツリー source: crates/awop-runner/src/runtime/task_cli.rs:305 の明示的 RetryCleanup は、同一 Task・project・client と認証済み CANCELED projection を確認して cleanup を呼ぶ。installed_cleanup.rs:181 の available adapter は server confirmation が必要として失敗を返し、:187 の cleanup 自体はローカル journal／checkpoint の retire までである。指定範囲の検索では、同 cleanup の通常実行呼び出しはこの手動 retry 以外に確認できなかった。
- 報告（未検証）: Control Plane source: crates/awop-control-plane/src/availability_cleanup.rs:353 の availability 判定は、各 canceled execution について元 session が現在 CONNECTED であること、Task が CANCELED であること、および最新 command に結び付く観測を要求する。:33、:83 は成功状態と process 停止、stale result 拒否、再開拒否、Worktree 破棄対象記録、availability transition の各肯定値を要求する。これは availability の判定であり、旧 safety row の acknowledge consumer ではない。元 session が閉じていれば、この判定も通らない。
- 報告（未検証）: Control Plane source: crates/awop-control-plane/src/bin/awop-db.rs:250 の drain は read-only の repeatable-read snapshot で、current generation の SAFETY lane にある PENDING／SENT row を数える。cleanup のローカル記録や availability 観測による例外はこの query にないため、該当 row が残れば drain を妨げる。
- 報告（未検証）: Runner の revision 上の留保: 調査した reconnect.rs、local.rs、runtime/recovery_session.rs は HEAD から変更されている。一方、installed_cleanup.rs と cancel_cleanup.rs は status 上変更されていない。作業ツリーの観察を Runner HEAD 単体の挙動として扱うことはできない。

## Follow-up

- 実際の旧 row と対応する cleanup 証拠の有無・identity・generation・session・受信状態を、安全な範囲で別途確認する。現時点では特定の旧 row を acknowledge または recover できる肯定的証拠は示されていない。
- 既存証拠が不足する場合は、旧 row と検証済み cleanup をどう結び付け、誰が durable に受理・照合するかを要件と受入条件に照らして設計・検証する。旧 row の skip、別 session への再割当、手動 acknowledge を根拠なく行わない。
