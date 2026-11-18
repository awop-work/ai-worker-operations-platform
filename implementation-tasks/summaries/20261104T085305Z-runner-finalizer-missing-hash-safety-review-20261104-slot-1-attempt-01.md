# runner-finalizer-missing-hash-safety-review-20261104 実行Summary

- Task: runner-finalizer-missing-hash-safety-review-20261104
- Worker: slot-1
- Attempt: 342a422b-9720-406c-9cdb-ba5d28b8a4a0
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-04T08:53:05.585Z

## 実行結果

読み取り専用レビューの結果、削除パスの不在と無関係な hash 失敗が同時に起きる場合の誤分類、パス確認中の symlink 競合、および要求された条件整理の未達を確認した。ファイル変更、テスト実行、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git diff -- src/finalizer/process-ports.ts: HEAD と現行差分を読み取り専用で比較した。
- source and test inspection: 指定範囲の実行経路、Worktree capability、fake test、要件と Ticket を静的に確認した。

## Findings

- 報告（未検証）: [P1] src/finalizer/process-ports.ts:562 — exit code 1 と REMOTE_STATE_UNKNOWN は不在固有の証拠ではない。defaultProcessRunner は認証以外の失敗を同じコードに分類するため、削除対象が実際に不在で、同時に Git が別の理由で exit 1 を返した場合も、573–579 行で MISSING として確定する。HEAD も任意の失敗を MISSING としていた既存欠陥だが、今回の修正後にも残る。requirements/04-workflow.md §7.7 と AWOP-09-19-C11-D1 は不確かな観測時の安全停止を要求する。不在に固有の検証可能な失敗分類を設け、同時発生ケースが UNKNOWN で後続 mutation なしとなる fake test が必要。tests/finalizer/git-finalizer.test.ts:636 の unrelated failure はファイルが存在する場合しか検証していない。
- 報告（未検証）: [P1] src/finalizer/process-ports.ts:571 — 各 lstatSync の間に確認済みの親ディレクトリが symlink に交換されると、次の lstatSync はその symlink を辿り Worktree 外を参照し得る。最後の assertValid は Worktree root の identity とその祖先を検査するが、内部ディレクトリの identity を固定しない（src/repository/task-worktree-lifecycle.ts:363–394）。静的 symlink を拒否する test はこの競合を検証しない。今回追加された filesystem access の問題として、途中コンポーネントを追跡しない安全なディレクトリ相対操作、または同等の保証を持つ境界を検討し、競合時に外部参照や不在確定が起きないことを検証する必要がある。
- 報告（未検証）: [P2] src/finalizer/process-ports.ts:562 — 新しい複合条件は終了コード、失敗分類、削除適格性、パス構文、filesystem I/O を一式に混在させ、長い混合条件を避けるという明示要求を満たさない。特に realpathSync の例外と failureCode の優先順位が短絡評価に隠れる。失敗分類、パス検証、Worktree 内の不在確認を順序を保った独立した判断として整理し、認証、不正成功値、例外、同時失敗の結果を維持することを確認する。
- 報告（未検証）: 確認事項: 正常な lifecycle binding は src/finalizer/task-worktree-binding.ts:92 で workflowContent を常に付与し、src/finalizer/process-ports.ts:535 の分岐が今回変更された hash 経路を迂回する。今回の fake test は workflowContent のない binding を使うため、通常 binding の観測経路に対する修正の効果は示していない。
- 報告（未検証）: 確認事項: 不正な成功 hash と任意例外は UNKNOWN、認証失敗は AUTHENTICATION_FAILED として扱われる。delete／rename の fake test は不在項目を digest から除外し clean baseline と一致することを確認するが、実 Git の挙動は未検証。root の realpath 完全一致は lifecycle が canonical path と root identity を検査する通常 binding と整合する一方、任意の非 canonical binding は新たに安全停止する。
- 報告（未検証）: 構成と旧経路: 対象ファイルの追加部分は既存の観測処理内にあり、今回の範囲だけでファイル分割を必須とする根拠は見つからなかった。旧 catch は置換されている。公開利用や指定範囲外の呼出元は確認していない。

## Follow-up

- 不在と無関係な非ゼロ失敗の同時発生、および内部ディレクトリの symlink 交換を再現できる局所検証を追加して修正を再レビューする。
- 通常の workflowContent binding での観測と、今回修正された fallback 経路の適用範囲を確認する。
