# review-resource-probe-values-dec02 実行Summary

- Task: review-resource-probe-values-dec02
- Worker: slot-3
- Attempt: 280102e0-5d4d-4d56-af7f-39e726af09b7
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T13:39:15.392Z

## 実行結果

固定版のソースと既存試験を比較した。3検査の主な判定理由は対応するが、公開結果の形、停止失敗時の扱い、終了状態の観測に差または未確認点がある。通常起動の全経路は指定された読取範囲内では原典を追えないため、製品経路の完全な照合は未了。

## 変更Path

- なし

## 検証

- 固定版ソース照合: 84ab9b8 src/security/resource-limit-probe.ts:227、253 と f25d5bc crates/awop-runner/src/security/resource_probe.rs:83、251: 独立関数: 旧 probeResourceLimits は正規化後に CPU・メモリ・実行時間を順に実行し3結果を返す。Rust probe_with_port は検証済み ResourcePolicy と ProbePort を受け同順の ProbeReport を返す。旧の再公開と呼出元は src/security/resource-limits.ts:14、31 と source-symbol-uses.tsv:4995 に記録され、旧本体内では runResourceLimitsProbe から呼ばれる。Rust の注入結果は native=false で、そのまま製品起動用の証拠にはならない。
- 固定版ソース照合: 84ab9b8 src/security/resource-limit-probe.ts:239、253、src/security/resource-limit-gate.ts:254 と f25d5bc crates/awop-runner/src/security/resource_probe.rs:55、74、251: 報告と通常起動: 旧 runResourceLimitsProbe は policy または {policy} を正規化し、checks、理由付き runnerDecision、outcome、platform、externalConnections=0、syntheticFixture=true を返す。旧ゲート生成は同関数を呼び結果を保持する。Rust probe は固定 MacOsProbe の結果を policy に結び付け native=true とし、enabled と checks を公開するが、旧報告の全フィールドと同形ではない。migration の historical-module-paths.tsv:799 と source-branch-observations.tsv:82 は旧通常経路と Rust installed_vm_task.rs:65 を示すが、同 runtime ファイルは読取範囲外のため実際の呼出・保存・結果伝播は原典未確認。
- 固定版ソース照合: 84ab9b8 src/security/resource-limit-probe.ts:36、88、157、191 と f25d5bc crates/awop-runner/src/security/resource_probe.rs:89、201: プラットフォーム: 旧は各検査で process.platform が darwin 以外なら UNAVAILABLE / macos-required。Rust は policy 検証後 supported() が false なら3件とも同じ理由で Unavailable。Rust はコンパイル対象 macOS を検査する。旧 existsSync と Rust is_file の差により、メモリ用パスが通常ファイル以外の場合の採否は同一ではない。
- 固定版ソース照合: 84ab9b8 src/security/resource-limit-probe.ts:52、88 と f25d5bc crates/awop-runner/src/security/resource_probe.rs:17、99、209: CPU: 両者とも /bin/sh で ulimit -t と無限ループを使う。終了125は UNAVAILABLE / cpu-limit-unsupported、正常終了は RELEASE_BLOCKER / cpu-overrun-not-terminated、非ゼロ終了・シグナルは APPLIED / cpu-overrun-terminated、期限内の終了未観測は RELEASE_BLOCKER / cpu-limit-not-observed、起動等の観測失敗は RELEASE_BLOCKER / cpu-probe-failed。Rust は停止失敗も not-observed に分類する。旧は終了後に最大250ms子の終了状態を待つ一方、Rust は try_wait を1回行うため、その時点で状態を取得できない場合は probe-failed となる差が残る。
- 固定版ソース照合: 84ab9b8 src/security/resource-limit-probe.ts:122、157、src/security/resource-limit-policy.ts:278 と f25d5bc crates/awop-runner/src/security/resource_probe.rs:108、223: メモリ: 両者とも taskpolicy と dd を用い、上限を KiB/1024 MiB、基準負荷を max(1, 上限/4)、超過負荷を上限+16 MiB とする。実行ファイルなし・基準の非正常終了は UNAVAILABLE / memory-policy-unavailable、基準時間切れは RELEASE_BLOCKER / memory-policy-baseline-timeout。超過負荷の正常終了・シグナル終了・時間切れ・その他はそれぞれ memory-overrun-not-terminated、memory-overrun-terminated、memory-overrun-observation-timeout、memory-limit-not-proven に対応し、シグナル終了だけ APPLIED。Rust は停止失敗を時間切れと同じ理由に分類する。
- 固定版ソース照合: 84ab9b8 src/security/resource-limit-probe.ts:191 と f25d5bc crates/awop-runner/src/security/resource_probe.rs:131、240: 実行時間: 旧は Node の interval、Rust は /bin/sleep 10000 を固定負荷として使う。期限前終了は RELEASE_BLOCKER / execution-ended-before-timeout、期限到達後の安全停止は APPLIED / execution-timeout-applied、停止失敗は RELEASE_BLOCKER / execution-time-stop-failed、観測失敗は RELEASE_BLOCKER / execution-time-probe-failed。両者とも停止猶予50msと policy の強制停止時間を使う。期限付近の競合と実環境の動作は未実測。
- 固定版ソース照合: 84ab9b8 src/security/resource-limit-probe.ts:70、111、150、219 と f25d5bc crates/awop-runner/src/security/resource_probe.rs:148、165: cleanup: 旧は各 workload の finally で生存中の process group に猶予0・強制1000msの停止を試み、cleanup 例外を無視する。Rust は期限到達時に停止し、待機エラー時にも停止を試みるが、正常に group 終了を観測した分岐では追加停止を行わない。どちらも固定 workload 用の空の子孫観測を使う。停止失敗後の残存プロセスの実挙動はこの範囲では確認できない。
- 既存固定試験の確認: 84ab9b8 tests/unit/awop-05-08-resource-limits-probe.test.ts:12、46、75: 既存試験は既定 policy、メモリ分類の固定入力と期待理由、受付判定を検証している。直接 probe 関数を呼ぶ試験ではない。migration の runner-resource-policy.md は以前の固定条件比較を記録するが、今回は再実行していない。計算負荷、テスト実行、125条件・39境界の再検査は行っていない。

## Findings

- 報告（未検証）: 観測事実: 旧の公開報告と Rust ProbeReport は同形ではなく、理由付き判定全体や platform 等を返す独立 API の互換性は確認できない。
- 報告（未検証）: 観測事実: Rust の終了状態取得は旧の最大250ms待機と異なり、状態をまだ取得できない場合は Unobserved に分類される。
- 報告（未検証）: 未確認: 指定範囲外の runtime 原典を読めないため、Rust 通常起動から probe への実呼出、結果の保存・伝播、および旧通常起動の全接続は既存 migration 記録による間接証拠に限られる。
- 報告（未検証）: 未確認: 実際の macOS での負荷、終了競合、cleanup 後の残存状態は実測していない。

## Follow-up

- 製品経路まで原典で確定するには、旧 src/runtime/installed-vm-task-boundary.ts と Rust crates/awop-runner/src/runtime/installed_vm_task.rs、および必要な起動元を読取範囲に追加する。
