# port-runner-resource-operations 実行Summary

- Task: port-runner-resource-operations
- Worker: slot-1
- Attempt: 83f5d562-e1a2-4be5-8417-a924ad0a9017
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T01:30:13.797Z

## 実行結果

84ab9b8 と f25d5bc の指定範囲をソース照合した。通常配布では両版とも明示的なテスト用 VM 境界なしに、このリソース probe を起動しない。明示注入時の事前検査には対応があるが、旧版が公開する単独の制限付き実行・停止 API とその結果契約は Rust に同等物を確認できなかった。VM 内の起動後監視全体は未照合。

## 変更Path

- なし

## 検証

- git show / git grep: 84ab9b8、f25d5bc の指定範囲: ソース照合のみ。プロセス起動、環境操作、テスト実行は行っていない。作業ツリーに既存差分があるため、比較は指定 commit の内容を使用した。
- source-behavior-index.tsv と関連索引の参照: 対象4ファイルは既存索引でも「配布側の参照先あり・挙動は部分照合」とされている。索引だけを一致の証拠にはしていない。

## Findings

- 報告（未検証）: 【通常配布と明示注入】旧 src/runtime/main.ts:1518 と src/runtime/installed-vm-task-boundary.ts:285 は testOnlyVmTaskBoundary がない場合 base を返し、probe を実行しない。明示指定時は同:300 で既定 policy の gate を生成する。Rust crates/awop-runner/src/main.rs:606、src/runtime.rs:672、src/runtime/installed_vm_task.rs:60 は明示された VmBoundary がある場合に既定 policy を probe し、検査失敗なら InstalledVmTask を生成しない。通常配布での実行経路の有無と、明示注入時の事前検査を分けて評価する必要がある。
- 報告（未検証）: 【policy・判定】旧 src/security/resource-limit-policy.ts:108、:186 と Rust crates/awop-runner/src/security/resource_limits.rs:12、:25 は6項目の既定値と数値範囲が一致する。旧は発行済みの凍結オブジェクトを検証する一方、Rust は型付き値と is_valid を使う。旧 evaluateRunnerEnablement（同:314）は空でない任意のチェック集合を受け、accepted status 以外の名前を返す。Rust probes_allow_start（同:59）は CPU・メモリ・実行時間を各1件、計3件要求して bool を返すため、公開関数の入力・戻り値は同一ではない。
- 報告（未検証）: 【CPU・メモリ・実行時間の事前 probe】旧 src/security/resource-limit-probe.ts:88、:157、:191 と Rust crates/awop-runner/src/security/resource_probe.rs:83、:201 は、CPU 超過終了、メモリの baseline 成功後の超過終了、時間切れ時の停止を検査し、未確認を遮断する。旧 runResourceLimitsProbe（:253）は checks、platform、runnerDecision 等を返し、Rust ProbeReport（:55）は policy と3件の checks を保持する。Rust の probe_with_port は合成入力を受けるが native=false のため実行許可の証拠には使えない（:74、:83）。旧 tests/unit/awop-05-08-resource-limits-probe.test.ts:46 はメモリ分類の条件を検査する記述があるが、今回実行していない。
- 報告（未検証）: 【起動と停止】旧 startResourceLimitedProcessGroup（src/security/resource-limit-gate.ts:142）は発行済み有効 gate と command・args を受け、taskpolicy のメモリ上限と shell の CPU 上限を付けて ProcessGroupChild を返す。Rust start_guarded（crates/awop-runner/src/security/resource_probe.rs:258）は対応する wrapper と policy に一致する native report を要求し io::Result<ProcessGroup> を返す。ただし f25d5bc の crates 内で start_guarded の呼出元は見つからず、明示 VM 経路は resource_start_allowed の後 VmBoundary から NativeHost を起動する（src/security/vm_boundary.rs:233、:341）。したがって wrapper が通常の VM task に適用されるとは確認できない。
- 報告（未検証）: 【旧公開 API で同等物を確認できない処理】旧 runResourceLimitedProcessGroup（src/security/resource-limit-gate.ts:195）は command・args・gate・停止オプションを受け、完了または timeout 後に子と group の終了を確認し、COMPLETED／TIMED_OUT／RELEASE_BLOCKER、exitCode、signal、stop、timedOut を返す。旧本体からの直接呼出は索引上ゼロ（source-symbol-uses.tsv:4975）。Rust には start_guarded と個別の process supervisor はあるが、この一体化された公開関数と同じ結果契約は対象範囲で確認できなかった。旧 stopResourceLimitedProcessGroup（同 gate.ts:153）は task-execution-process.ts:434 から呼ばれ stop 結果を返すが、Rust に gate を引数とする同じ公開停止 API は確認できなかった。
- 報告（未検証）: 【起動後 timeout】旧 src/execution/task-execution.ts:416 は task 開始後に境界のテスト用 timeout、または gate policy の executionTimeoutMs を使って timeout event を発生させ、src/execution/task-execution-process.ts:418 の停止経路を持つ。Rust 明示 VM 経路は src/security/vm_boundary.rs:264 で boundary の duration_ms を timeoutSeconds に変換し、main.rs:611 は 30000ms を渡す。旧 policy の既定150ms と、Rust VM 境界の30秒は同一の設定・監視経路ではない。停止と guest 側の監視結果が全条件で等価かは未確認。
- 報告（未検証）: 【ディスク】旧 src/security/resource-limits.ts:40 の対象は CPU・メモリ・実行時間の3種であり、指定4ファイルにディスク上限の項目はない。したがって、この限定範囲からディスク上限検査の移植漏れは導けない。
- 報告（未検証）: 【公開分類 API】旧 classifyLimitProbe（src/security/resource-limit-policy.ts:258）は supported・applied・measured から status と reason を返し、旧公開面 src/security/resource-limits.ts:25 から再公開される。索引 source-symbol-uses.tsv:4987 では旧本体の直接呼出はない。Rust には ProbeStatus とメモリ専用 classify_memory_probe（resource_limits.rs:83）があるが、この汎用分類 API と reason の組を返す同等物は確認できなかった。

## Follow-up

- VM guest の CPU・メモリ・ディスクの起動後監視と停止について完全な一致を判定するには、明示 VM 経路の guest 実装と結果・停止処理を追加で照合する必要がある。
