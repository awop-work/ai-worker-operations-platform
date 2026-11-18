# worktree-outcome-connected-design-20261104 実行Summary

- Task: worktree-outcome-connected-design-20261104
- Worker: slot-2
- Attempt: 5815df02-e028-4fbf-bb5f-dfdf4bc60e61
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-04T14:24:01.312Z

## 実行結果

Worktree の検証結果を発生元から明示的に伝える段階移行を設計した。最初の接続スライスは capability の再検証、path helper、execution gate と直接の利用側をまとめて変更する。残りの lifecycle 作成・Git 経路は次段階で移行する。ただし、宣言された読取範囲外にも直接利用側があるため、全呼び出し元の挙動と最終的な互換性は未確認。

## 変更Path

- なし

## 検証

- 指定範囲のソース、Ticket、前回 Summary、関連テストの読み取りと参照検索: 実施。テストや実 Git 操作は契約に従い実行していない。

## Findings

- 報告（未検証）: 観察: src/repository/task-worktree-lifecycle-support.ts:105 は code と安全な field を持つ tagged Error を作り、同:258、src/repository/task-worktree-path.ts:40、src/repository/task-worktree-git.ts:249 の fail が送出する。src/execution/task-execution-gate-preparation.ts:216 はその guard で worktree-boundary-unavailable と process-isolation-unavailable を分類する。任意の Error の name、code、field を信頼する代替はこの分類の根拠にならない。
- 報告（未検証）: 観察: 同 support.ts:466 の frozen object と WeakSet、src/repository/task-worktree-lifecycle.ts:348 の lifecycle 発行と状態・inode 再検証は本物の capability identity であり維持すべき。Error の identity とは役割が異なる。現状、capability 検査自体で予期せず例外が出ると gate は process-isolation-unavailable とし、発行済み capability の assertValid が投げた予期しない例外は support.ts:493 で WORKTREE_CONFLICT に正規化される。
- 報告（未検証）: 提案・第1段階: 内部結果を例えば { ok: true, value: T } | { ok: false, code: TaskWorktreeLifecycleErrorCode, field?: SafeInputField } と定義する。field は既存 SAFE_INPUT_FIELDS の限定型にし、結果は自前の検証分岐でのみ生成する。getExecutionBoundary の callback を明示結果を返す検証に変更し、未登録 capability、terminal、task/path 不一致、filesystem identity 変化をそれぞれ現在の code で返す。発行済み callback 内の予期せぬ例外は現状どおり conflict に正規化し、capability の形状検査自体から漏れる例外は gate の process-isolation-unavailable にする。
- 報告（未検証）: 提案・第1段階の接続: path.ts の assertNoSymlinkComponents、readFilesystemIdentity、assertFilesystemIdentityUnchanged、inspectTarget、および support.ts の boundary 検証・resolveTaskWorktreePath に結果を返す内部実装を設ける。既存の他の lifecycle 呼び出し元には一時的な互換 adapter を残し、旧 code と安全な message を維持する。gate は結果の失敗を worktree-boundary-unavailable、結果を得る前の予期せぬ throw を process-isolation-unavailable に振り分ける。Error を判別用に投げたり、合成 sentinel 例外を作ったりしない。
- 報告（未検証）: 提案・直接利用側: process-isolation.ts:373 と同:457 の境界検証、同:468 の path 解決を結果に接続し、既存の固定メッセージの built-in Error を必要な公開境界でのみ送出する。process-group.ts:360 と vm-task-os-boundary.ts:321,359 の再検証・起動順序は維持する。runner-task-ingress.ts:748,754 と lifecycle.ts:531 の assertion 契約も同じスライスで adapter に接続し、失敗時に処理を続けない。resolveTaskWorktreePath の最後の再検証も削除せず、現在の例外処理位置による差を確認する。
- 報告（未検証）: 観察・path: path.ts:113 は正規化前に symlink と '..' の組合せを検査し、macOS の限定 alias だけを許す。support.ts:505 は lexical containment、既存祖先の realpath、再度の symlink・canonical containment、最後の capability 再検証を行う。path.ts:361 と lifecycle.ts:358 は dev/inode を保存し、同一 path の差し替えも拒否する。結果化ではこれらの順序、missing leaf の扱い、通常の不正入力の INPUT_INVALID と境界違反の WORKTREE_CONFLICT を変えない。
- 報告（未検証）: 観察・例外: path.ts:186 の prototype 検査と同:199 の ownKeys／descriptor 検査は一部の Proxy 例外を INPUT_INVALID に変換するが、readRequired の property access など全操作を一律に捕捉してはいない。filesystem では ENOENT を missing とする箇所と、それ以外を固定 code に変換する箇所が異なる。新しい広域 catch でこれらを一括分類せず、各既存 catch の範囲を保持する。
- 報告（未検証）: 提案・第2段階: path.ts の入力解析、repository identity 検証、lifecycle.ts の prepare/create/open、terminal 遷移、binding source と、task-worktree-git.ts の runGitCommand、runGitRawCommand、parseGitAbsolutePath、parseObjectId、listing と branch 検査を結果型へ移行する。Git runner の throw・非文字列・非ゼロ終了は GIT_COMMAND_FAILED に正規化し、既存 code を任意の thrown object から継承しない。currentFileDigest の missingAllowed 時の MISSING 分岐はそのまま残す。全利用側の移行後に tagged Error factory、guard と一時 adapter を除去する。
- 報告（未検証）: 検証提案: tests/unit/awop-05-08-process-isolation.test.ts の stale／途中無効化を結果型に合わせ、未登録の模倣 capability、発行済み capability の terminal・inode 差し替え、Proxy の各 trap 例外、偽造 Error の code/name、filesystem の ENOENT とその他の失敗、symlink/../、外部 path、missing leaf、二度目の再検証失敗を追加する。gate は既知の境界失敗と形状検査の予期せぬ例外でそれぞれ二つの disabled reason を検証する。Git fake は非文字列、throw、失敗、削除済み path、malformed listing と code を検証する。
- 報告（未検証）: 最終検証提案: tests/integration/awop-10-05-c1-runner-reconcile-git-waiting.test.ts:31 の実 Git 観測と同:106 の hash 失敗を新契約に合わせ、別途 Ticket の作成・再利用、traversal、symlink、repository 差し替え、別 binding、絶対 path 非漏えいを実 Git で確認する。テストの存在だけで実行済みとは扱わない。
- 報告（未検証）: 未解決: 参照検索で src/runtime/task-checkpoint-host.ts、src/runtime/task-workflow-host.ts、src/finalizer/task-worktree-binding.ts にも直接利用が見つかった。これらは宣言された読取範囲外で本文と失敗処理を調査していないため、adapter の撤去や全体移行を安全に確定できない。また spec の対応要件本文は読取範囲に含まれず、Ticket との照合に限定した。

## Follow-up

- 実装担当には、runtime と finalizer の直接利用側、および対応要件本文を読取範囲に含めて契約と失敗処理を確認した上で、接続スライスの adapter 撤去時期を確定してほしい。
