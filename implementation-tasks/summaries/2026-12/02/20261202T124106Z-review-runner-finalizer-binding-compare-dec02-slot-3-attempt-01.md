# review-runner-finalizer-binding-compare-dec02 実行Summary

- Task: review-runner-finalizer-binding-compare-dec02
- Worker: slot-3
- Attempt: be3960bc-9eff-46dc-bf06-5eff34b28001
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-02T12:41:06.882Z

## 実行結果

固定版 84ab9b8 と f25d5bc をソースで比較した。観測範囲は指定された2点であり、ファイル全体の適合判定ではない。

1. 作業ファイルの更新: 旧版の resolve は lifecycle の record・boundary・repository binding を取得し、assertValid を1回呼ぶが、ファイル内容は読まない。assertValid 自体も lifecycle identity と boundary の再検証であり、内容照合はしない（84ab9b8:src/finalizer/task-worktree-binding.ts:43,61,87）。observe は assertValid → observeTaskWorkflowContent → assertValid の順。内容観測は scan を2回行い、各 scan 内で HEAD と index を開始時・終了時に1回ずつ比較し、2回の stabilityFingerprint を1回比較する。fingerprint には HEAD、index、各ファイルの観測値と directory stamp が含まれるため、HEAD と index が同じでも2回の scan 間に観測値が変われば失敗する。比較できるのは2回の観測値であり、その後の更新まで保証するものではない（84ab9b8:src/runtime/task-workflow-host.ts:193-260）。通常の Git observeWorktree はさらに観測前後の HEAD・branch・porcelain status を各1回比較し、失敗を UNKNOWN 等へ変換する（84ab9b8:src/finalizer/process-ports.ts:539-574）。

Rust の binding／validate は所有権、session、Git link や filesystem identity を検証するが、作業ファイルの内容を比較しない（f25d5bc:crates/awop-runner/src/repository/system_worktree/finalizer.rs:99-132）。snapshot は stage を1回行い、isolated index への git add --all で得た tree から digest を1回算出する。stage の前後で HEAD と元 index を1回、digest 後に同じ HEAD と index をさらに1回比較するが、作業ファイルを再走査して tree や内容を照合しない。したがって HEAD と index が不変で、git add が対象を読んだ後に作業ファイルだけが更新された場合、その snapshot 内の2回の照合では更新を検出できない（同:235-251,260-300）。COMMIT の通常経路は最初の snapshot の digest を command と比較し、validate 後の commit 内でも stage・digest を再実行して command と比較し、成功後は snapshot を再取得する。更新時点によっては後続の照合で停止するため、常に検出不能とはいえない（同:303-316、f25d5bc:crates/awop-runner/src/finalizer.rs:272-298）。

2. transport: 旧版の単体 API は dispatch で command・payload digest・scope・session 形式を検証し execute の戻り値を parseRunnerFinalizerResult で正規化する。sendResult は入力結果を同じ parser で正規化して送信後に markResultSent、dispatchAndSend は dispatch の正規化結果を送信後に markResultSent する。送信失敗と送信状態の記録失敗は別エラーになり、isResultSent は finalizer の関数をそのまま公開する（84ab9b8:src/transport/finalizer-transport.ts:58-143,146-228）。通常の production loop は currentSession → pendingCommands の配信 → claim → dispatchAndSend の順で、ACCEPTED／DUPLICATE 以外は送信失敗として通知済みにせず、例外後に待機して再試行する（84ab9b8:src/runtime/finalizer-production-loop.ts:76-155）。別の ingress 経路は current session と generation を照合し、再接続時の replayPending では保存 generation と現 session の generation を比較してから送信する。この箇所単体では旧 sessionId の一致を要求していない（84ab9b8:src/execution/runner-finalizer-ingress.ts:142-205,208-246）。

Rust には同形の公開 dispatch／sendResult／isResultSent はなく、Production::claim_finalizer は session 用 request parser → HTTP → request 対応 response parser、send_finalizer_result も delivery request parser → HTTP → response parser の順である。HTTP redirect・不正 JSON／想定外 2xx、認証失敗、その他 4xx、一時障害を分類する（f25d5bc:crates/awop-runner/src/transport/production.rs:553-578、crates/awop-runner/src/transport/finalizer.rs:25-74）。通常起動は接続中かつ session 全体が現在値と一致する間、保存済み結果を先に retry してから claim する。保存結果は sessionId と restoreGeneration の両方の一致、command／result の対応等を要求し、UNKNOWN は再送対象から除く。ACCEPTED／DUPLICATE 後も current と保存内容を再確認して通知済みにする（f25d5bc:crates/awop-runner/src/runtime/installed_finalizer.rs:41-112,258-310）。新規 claim は codec と journal の command／result 対応検証を経て実行し、実 HTTP の受理後に通知済みにする（同:128-205、crates/awop-runner/src/runtime/installed_finalizer/claimed.rs:41-55,116-167）。単体利用では FinalizerJournal の Inputs が live session と正規 wire 変換を供給する契約であり、check は sessionId・generation・execution と scope を確認する。通常起動の Wire は current が偽なら session を返さないが、独立した実装の Inputs にその性質を自動的に付与するものではない（f25d5bc:crates/awop-runner/src/transport/finalizer.rs:76-125、crates/awop-runner/src/runtime/installed_finalizer/claimed.rs:59-82）。

## 変更Path

- なし

## 検証

- git show / git grep at 84ab9b8 and f25d5bc: 指定固定版の対象実装と呼び出し経路を読み取り専用で比較。テストや実装は実行していない。

## Findings

- なし

## Follow-up

- なし
