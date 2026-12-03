# AWOP-09-22-C2 実行Summary

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-26T06:01:31Z

## 実行結果

Task と Project に属する現行世代の取消結果と後処理の証跡を使い、Dashboard と Task Detail に Runner の再利用可否を表示する。後処理が繰り返し失敗した場合は、該当する失敗理由と再試行・手順の選択肢を返す。

## 変更Path

- `crates/awop-control-plane/src/availability_cleanup.rs`
- `crates/awop-control-plane/src/browser_dashboard.rs`
- `crates/awop-control-plane/src/browser_dashboard_execution.rs`
- `README.md`

## 検証

- 隔離 PostgreSQL で通常時の表示、4回目の後処理失敗と2つの操作、必要な証跡がすべて確認できたときの `AVAILABLE` を確認した。
- 整形確認、警告をエラーとする Clippy に成功した。同じ変更を含むワークスペースでは通常実行の123テストが成功した。専用 DB を必要とするテストは通常実行とは別に検証した。

## Findings

- 後処理の元イベントや raw evidence は Dashboard に返さない。

## Follow-up

- 実 Runner の取消と再接続を通した確認は、今回のローカル検証には含めていない。
