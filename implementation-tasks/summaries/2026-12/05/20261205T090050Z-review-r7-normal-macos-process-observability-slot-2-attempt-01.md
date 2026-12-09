# review-r7-normal-macos-process-observability 実行Summary

- Task: review-r7-normal-macos-process-observability
- Worker: slot-2
- Attempt: 2b780f42-e8d7-4c6e-9208-540ff33a52a1
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T09:00:50.232Z

## 実行結果

起動前の取消しと起動後の停止確認は別の条件である。指定範囲では、通常の installed Runner が実際にどの macOS observer を渡すか、また process group 停止後に子孫の消滅をどう証明するかを確認できなかった。

## 変更Path

- なし

## 検証

- 読み取り専用のソース・要件調査: 実施。テスト、プロセス、サービスは起動していない。
- git ls-tree -r --name-only 84ab9b8 -- crates/awop-runner/src/analysis crates/awop-runner/src/cli_adapters crates/awop-runner/src/runtime/initial_analysis.rs: 旧 pin に指定した Rust パスは存在しない。旧実装との動作比較は指定範囲内の証拠だけではできない。

## Findings

- 報告（未検証）: 確認事実: crates/awop-runner/src/cli_adapters/process_io.rs:222 は spawn 直前の取消しを検出して CancelledBeforeStart を返す。同ファイル:439 のテストは存在しない実行ファイルを使い、取消し済みなら spawn されないことを確認する。この根拠は、起動後のプロセス停止を証明するものではない。
- 報告（未検証）: 確認事実: installed analysis lane は crates/awop-runner/src/runtime/initial_analysis.rs:190 で observer factory を受け取り、同:280 で生成した optional observer を Handler へ渡す。crates/awop-runner/src/analysis/handler.rs:213 と :255 はそれを TypeScript bridge と、設定されていれば semantic supervisor へ渡す。後者の Codex 実行は crates/awop-runner/src/analysis/initial_impact.rs:185 から process_io に到達する。
- 報告（未検証）: 確認事実: crates/awop-runner/src/cli_adapters/process_io.rs:225 で process group を開始し、同:245 で起動後の取消しを検知すると、同:315 で group.stop に observer を渡す。crates/awop-runner/src/analysis/supervisor.rs:27 と handler.rs:232 は SafeStop と ReleaseBlocker を区別し、runtime/initial_analysis.rs:309 は ReleaseBlocker または Uncertain の場合に以後の analysis を停止する。
- 報告（未検証）: 確認事実: macOS 専用の process_io.rs:493 のテストは実際の /bin/sleep に対して取消し後の SafeStop を要求するが、observer は同:327 の常に空の Complete を返すテスト偽物で、実際の子孫消滅や native observer の動作を独立に検証しない。runtime/initial_analysis.rs:610、:716、:722 のテストは実子を起動し observer が Unavailable の場合の停止保留を確認するが、取消し後の子孫消滅は assertion していない。
- 報告（未検証）: 未解決の境界: process_io.rs:315 の ProcessGroup::stop 実装、通常起動時の observer factory の構成、および旧 pin の対応実装は指定 read scope 外にある。そのため group shutdown 後に native observer が何を観測できるか、通常 installed entrypoint がその observer を使うか、旧 Runner との受入上の差異は判定できない。要件 requirements/05-local-runner.md の 8.4 は、取消し済み Task の旧 process group の終了と消滅確認を要求する。

## Follow-up

- 通常 entrypoint と native observer の構成・実装、ProcessGroup::stop、および旧 pin の対応ソースを読み取り範囲に追加し、既存の macOS 実プロセステストまたはその不足を確認する。
