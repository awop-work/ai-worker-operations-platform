# AWOP-05-11-C6-R10 Rust Runner の試験 VM 実測

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-25T08:32:36Z

## 実行結果

停止中の AWOP 試験専用 VM から使い捨てのディスクと起動素材を複製した。原本のファイルに変更がないことを確認した。コピーの最初の実行では VM 起動後に Agent が応答せず、結果と停止が未確認として保持された。コピーを読み取り専用で調べると、Task 制御 Agent と起動設定がなかった。現行 Fixture からビルドした Agent と起動設定をコピー側に導入した。

## 検証

- 現作業ツリーと同じ Rust の VM 境界から、現行 Swift Host を起動した。ネットワークデバイスを持たず、合成 Worktree だけを共有した。macOS の CPU、メモリ、タイムアウトの事前検査を通過した。
- 固定の合成 Repository Command が実 Guest で終了コード0となった。Agent 認証、Task 開始、認証済み結果、Task プロセスツリーの停止、Guest 停止、Worktree 共有解除、Host 制御状態の解放を確認した。保持対象は0件。
- コンパイルと並行した再試行では CPU 制限の観測期限が先に達し、開始が拒否された。検査条件は変えずに実行し直した。

## Findings

- R10 の旧版受入条件では、明示的に設定した試験 VM が合成 Repository Command を扱う。通常の Task 受領と Provider egress が未確認の AI CLI は閉じる。
- 今回は VM 境界から先を実測した。installed Runner の ingress から同じ境界を使う接続は、更新版 Held Lease 契約の固定リビジョンを使う候補にある。現行の固定版を使う作業ツリーではこの接続は未反映。

## 取消しの検証

最初の取消しでは Swift Host がゲストから認証済みの結果を受け取ったが、終了コードなしの結果で `exitCode` を省略した。Rust は既存のキーを要求するため受理せず、資源を保持した。Swift Host に明示的なエンコードを追加し、契約どおり `exitCode: null` を出すよう修正した。

- `native/vm-task-host.swift` を再ビルド・署名した。実 Guest に送った取消しで認証済み結果、プロセスツリー解放、Guest 停止、Worktree 共有解除、Host 制御状態の解放を確認した。保持対象は0件。

## 組み合わせ検証

- Swift Host の既存チェック3件に成功し、起動前の不正な Request の拒否と認証済みイベントの検証を確認した。
- 現在の Runner、Workflow 結果処理と Held Lease／VM 接続候補を一時作業領域で組み合わせ、Workspace テスト272件が成功した。候補にはまだ固定リビジョンがないため、現行固定値の照合1件を除いた。実 Control Plane への接続は実施していない。

同じ Developer ID で署名された App 内の VM ヘルパーでも、ネットワークなしの実 Guest で合成 Task が正常終了し、終了コード0、ゲスト・Worktree 共有・制御状態の解放を確認した。
