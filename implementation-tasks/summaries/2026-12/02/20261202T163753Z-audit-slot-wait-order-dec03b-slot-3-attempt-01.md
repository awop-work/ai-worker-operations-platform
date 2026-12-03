# audit-slot-wait-order-dec03b 実行Summary

- Task: audit-slot-wait-order-dec03b
- Worker: slot-3
- Attempt: a41a228a-6a32-4d41-bf69-6287584ead45
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T16:37:53.298Z

## 実行結果

固定ソース上では、重いExecutionは両実装とも空き枠を待たず、Secret Scannerは待機後に現在の可否を確認する。Rustは待機前にも認可する点が旧TSと異なる。既存120条件の固定版を取得できなかったため、未収録条件の確定と配布物での挙動の判定は未完了。

## 変更Path

- なし

## 検証

- git show / git grep: Runner HEAD 1699715a3367d5f2b5e7314d115b98911a1da718 と仕様 HEAD 5745daea6056a689a71450e2ec438f8c9a3c7500 を読み取り専用で比較。テストは実行していない。
- git show HEAD:docs/migrations/rust/2026-11-30-parity: 仕様リポジトリのHEADには指定パスが存在せず、120条件の固定版を確認できなかった。

## Findings

- 報告（未検証）: 観察・要件: requirements/05-local-runner.md:82-88 は重いExecutionをRunnerごとに1件、Secret Scannerを別Queueで既定2件・設定1〜4件とする。requirements/09-interface-and-artifacts.md:228 はQueue上限時に送信を待機させ、未検査データを送らないことを求める。
- 報告（未検証）: 観察・重いExecution: src/execution/execution-slots-queue.ts:690-708 は使用中なら即時拒否し、枠を確保して認可した後、閉鎖を再確認して実行する。crates/awop-runner/src/execution/slots.rs:67-83 も try_acquire でBusyを返し、取得後の認可と開始予約を行う。どちらも重いExecutionを枠待ちさせるQueueではない。
- 報告（未検証）: 観察・Scannerの待機前後: TSは src/execution/execution-slots-queue.ts:744-778 で受付時に入力と開放状態を確認して投入し、枠が空いて取り出された後に現在のgeneration、credential、project scopeを認可する。同ファイル:665-674、:579-638、:754-764。Rustは crates/awop-runner/src/execution/slots.rs:85-105 で開放確認と認可を先に行い、permit待機後に開放状態と認可を再確認する。したがって受付時に不許可でも待機中に許可へ変わるケースは、TSでは取り出し時の状態で判定される一方、Rustでは待機前に拒否される。
- 報告（未検証）: 観察・実行後と閉鎖: TSはScanner処理前後にgenerationの古さを確認し、closeは未開始の待機項目を拒否する。認可中の項目も開始前の開放確認で止まり、すでに開始した処理はcloseだけでは中断しない（src/execution/execution-slots-queue.ts:754-785）。RustはcloseでSemaphoreを閉じ、待機中の取得をClosedにし、開始予約前なら閉鎖を検出する。予約後の作業はcloseだけでは取り消さない（crates/awop-runner/src/execution/slots.rs:38-65、:96-105）。Scannerの呼出層は検査後にも認可し、拒否ならproofを発行しない（crates/awop-runner/src/artifacts/scan.rs:120-148）。
- 報告（未検証）: 観察・呼出元: 固定Runnerの通常起動側は crates/awop-runner/src/runtime.rs:783 でServiceを作り、runtime/execution.rs:208-211 のSlotsを、同ファイル:338-355 と execution/ingress.rs:442-447 を経て重いExecutionに使用する。Scanner側は artifacts/scan.rs:127-140 と runtime/installed_artifact.rs:140-143、:311 が部品接続を示すが、固定HEADでInstalledArtifactを生成する呼出元として確認できたのは同ファイル:498、:671の試験のみであり、通常起動からScannerに到達すると断定できない。
- 報告（未検証）: 観察・既存部品試験: TSの tests/unit/awop-05-05-execution-slots-queue.test.ts:96-109 は待機中のcloseと実行中処理の完了、:490-516 は待機中の認可変更を扱う。Rustの crates/awop-runner/src/artifacts/scan.rs:209-236 は待機を伴わない3回目の認可拒否、:258-266 は閉鎖済みQueueを扱う。試験の存在は実行結果を意味しない。
- 報告（未検証）: 提案・追加試験候補: Scanner枠を塞いだ状態で、受付時不許可から待機中に許可へ変わる場合、許可から不許可へ変わる場合、permit取得後の認可中にcloseされる場合をそれぞれ制御して比較する。通常起動から到達可能なScannerの接続と、実際の送信抑止も別途確認する。これらが既存120条件に含まれないとは、現時点では判断できない。

## Follow-up

- 既存120条件を含む固定Commitまたは固定版の資料、および比較対象の配布RustのCommitを提示してください。指定パリティ資料は仕様リポジトリのHEADに存在せず、作業ツリー上の内容は固定版として扱っていません。
