# AWOP-05-09-C2 Rust Runner の Cancel 後の再接続

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-25T07:57:32Z

## 実行結果

新しい Session で認証した Cancel と、ローカルで保持する停止対象の旧 Execution を別々に照合する。Task、Execution、Runner、Repository、Project の一致と Session の交代を確認する。復元後は新しい Session で認証し、停止には旧所有者の Restore Generation を保持する。停止状態の観測、最大4回の試行、失敗通知、手動確認の処理を非同期にした。各待機から戻るたびに Session を確認し、交代後に Worktree を破棄対象へ変更したり受領を再開したりしない。

## 変更Path

- `crates/awop-runner/src/{cancel/remote,recovery/cancel_cleanup,runtime/operations}.rs`

## 検証

- 現行の固定 Protocol で、4回試行、手動再試行、停止確認後と再試行待ち中の Session 失効、停止対象より古い Restore Generation と不一致の Session 拒否を fixture で確認した。起動経路の fixture 3件を再実行し、世代が進んだ Session でも停止には旧 Generation を使うことを確認した。
- Lease と VM のローカル契約候補と結合し、ライブラリ253件、統合2件が通過。固定リビジョン照合1件はローカル候補を参照するため除外した。候補パッチ `runner-lease-installed-vm-finalizer-candidate-20261125.patch`（SHA-256 `19880638c598d9e00e234be9d15f71be5483c1e8e4ce20c29240a7bdbc8a2e26`）の適用可否も確認した。
- macOS の CPU・メモリ・実行時間のプローブを使う試験用ホストの起動選択テスト1件も別に通過した。実ゲストは起動していない。

## Findings

- 通常起動から観測済みの停止証拠を供給する Port と既存の Worktree 状態へ接続する工程は未完。上記のテストは隔離した状態とローカルの合成 Session を用いた。実 VM と Control Plane は未検証。

## Follow-up

通常起動の実行ホストを接続し、同じ所有者の停止と Worktree の破棄対象化を確認する。再起動後も旧所有を確認できる証拠を整え、PAUSED の通知と手動操作を照合する。
