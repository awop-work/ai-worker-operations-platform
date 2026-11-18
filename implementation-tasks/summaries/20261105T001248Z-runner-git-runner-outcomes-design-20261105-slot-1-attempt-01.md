# runner-git-runner-outcomes-design-20261105 実行Summary

- Task: runner-git-runner-outcomes-design-20261105
- Worker: slot-1
- Attempt: a2b73a38-cb56-498a-9b17-500117be14e3
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-05T00:12:48.628Z

## 実行結果

共有 Git 実行境界を明示的な結果へ移行する具体案を整理した。Repository identity、Worktree、Workflow、Remote cancel、Checkpoint の接続先と検証対象を特定した。指定範囲外の利用箇所と Worker の失敗・timeout テストの実装可能性は未確認のため、完了ではなく partial とする。

## 変更Path

- なし

## 検証

- source inspection and git diff --stat: 読み取りのみ実施。多数の既存差分があることを確認した。テスト、実 Git 操作、外部接続は実行していない。

## Findings

- 報告（未検証）: 観測事実: src/repository/repository-identity.ts:111 の GitCommandRunner は現在 (args, cwd) => string。repository identity 自体も別の private defaultGitCommand を持ち、同ファイル:304 で spawnSync の失敗を例外化し、成功出力を trim する。:326 の remote、:351 の branch、:551 の root が共有型を消費する。branch は現在、実行例外を branch missing に写像する。
- 報告（未検証）: 観測事実: src/repository/task-worktree-git.ts:256 の公開 defaultGitCommand は raw stdout を返し、失敗時は lifecycle error を送出する。:291 の runGitRawCommand は例外を捕捉し、発行済み lifecycle error の code を保持し、それ以外を Git failure にする。:281 の runGitCommand は成功値だけ trim する。src/repository/task-worktree-lifecycle.ts:293 は既存の unwrapWorktreeValidation を通じて public lifecycle error に変換し、:494 で注入 runner または default を選択する。既存の public failure boundary は src/repository/task-worktree-lifecycle-support.ts:71-77、:115-133 の WorktreeValidation から TaskWorktreeLifecycleError への変換であり、今回この外側の契約を維持できる。
- 報告（未検証）: 提案する共有型: GitCommandOutcome = { ok: true; stdout: string } | { ok: false; kind: 'command_failed' } | { ok: false; kind: 'worktree_failure'; code: TaskWorktreeLifecycleErrorCode; field?: SafeWorktreeInputField }。GitCommandRunner はこの型を返す。実装上の型循環を避けるため、共有型に Worktree 固有 code を直接置く代わりに、GitCommandRunner 自体は成功または command_failed のみとし、Worktree 固有の期待失敗は Git 呼び出しより上位の既存 WorktreeValidation として返す案を優先する。既存 fake が runner から任意の lifecycle code を発行する振る舞いまで維持する必要がある場合は、明示的な worktree_failure variant を共有型に追加し、その許容範囲を確定する必要がある。
- 報告（未検証）: 推奨する最小形の具体的な内部分類: GitCommandOutcome = { ok: true; stdout: string } | { ok: false; kind: 'command_failed' }。呼び出し側の安全な実行結果は同じ成功形に加え { ok: false; kind: 'injected_exception' } と { ok: false; kind: 'invalid_result' } を持つ。defaultGitCommand は spawn 例外、error、非ゼロ status、非文字列 stdout を command_failed にする。注入関数の throw は Error の name、code、field を一切読まず injected_exception、型外返却や不正な結果は invalid_result にする。いずれも通常の Worktree 境界では固定 Git failure に写像する。Worktree 固有の期待失敗は既存 WorktreeValidation の code/field で表し、例外や identity registry から復元しない。
- 報告（未検証）: 観測事実と互換性上の判断: src/repository/task-worktree-git.ts:152-161 は削除または rename 元について hash-object のすべての失敗を MISSING と扱う。tests/unit/awop-05-08-process-isolation.test.ts:21-75 は発行済み例外の分類と、削除対象ではその例外さえ MISSING にする現在の挙動を固定している。提案では明示された command_failed のみ MISSING とし、注入例外や不正結果は失敗として伝える。これは意図的な安全側の挙動変更であり、対応テストの期待値も変更する。Git の非ゼロ終了が本当にファイル不存在を意味するかは現状判別できず、障害を MISSING とみなす既存リスクは残る。
- 報告（未検証）: 実装順序: 1. 共有結果型と二つの default producer を移行し、既存の環境、引数、cwd、stdio を維持する。2. identity の root、remote、branch を結果分岐に移し、既存の公開エラーと branch missing の写像を維持する。3. Worktree の raw/trimmed helper を結果分岐に置換し、例外の tagged-error 判定を削除する。既存の WorktreeValidation と public unwrap は残す。4. src/runtime/task-workflow-host.ts:154 と :275 の直接呼び出しを明示分岐へ移し、失敗時は当該 workflow の既存の安全な失敗境界へ写像する。各コマンドで結果を検査し、throw-only adapter を新設しない。5. src/runtime/remote-cancel-production-host.ts:606-617 は既存 runGitCommand の結果検査を維持する。6. fake をまとめて移行し、型検査と指定テストを同じ snapshot で実施する。
- 報告（未検証）: 安全性: src/repository/task-worktree-git.ts:206-238 の root、HEAD、branch、status、index、各 hash-object の順序と引数を保持する。status および ls-files の NUL 区切り raw stdout とファイル名末尾空白を保持し、従来 trim していた値だけ trim する。:113-149 の rename/copy 処理、:316-336 の絶対 Path・symlink・実体検査、src/repository/task-worktree-lifecycle.ts:288-306 の作成前後検査を移動しない。Ticket AWOP-05-07-C2 は traversal、symlink escape、repository 差し替え、別 Project 混入および Server/Artifact/Error への絶対 Path 漏えいの防止を要求する。stdout、stderr、例外文字列、cwd を公開エラーへ含めない。
- 報告（未検証）: Checkpoint: src/runtime/task-checkpoint-host.ts:101-137 は残り deadline で Worker を終了し、message のみ成功、error/exit/timeout は固定エラーにする。Worker は観測成功時だけ Git state を送信し、結果失敗または例外時は exitCode 1 とする。:366-368 の二回目の観測一致も維持し、観測失敗で checkpoint を作成・保存しない。SAFE_STOP の判定と deadline を延長しないことも維持する。Worker failure、timeout、保存なしの専用 fake が現状揃っているとは確認できず、実装時に追加または既存テストで実証する必要がある。
- 報告（未検証）: 同時に実行する候補: tests/unit/task-worktree-observation-fake.test.ts の rename/copy と descriptor 読取順、tests/unit/task-worktree-input-outcomes.test.ts の入力順・不正 object ID・path、tests/unit/awop-05-08-process-isolation.test.ts の raw/trim・分類・偽造・順序、tests/unit/local-repository-identity.test.ts と tests/unit/initial-analysis/repository-binding.test.ts の binding・remote 差し替え・branch・非漏えい、tests/unit/awop-04-13-host-checkpoint.test.ts と tests/unit/awop-04-13-normal-checkpoint.test.ts の拒否・deadline・safe stop。加えて command_failed／throw／偽造 Error／不正戻り値を削除・rename・copy の各ケースで区別し、Worker failure・timeout・checkpoint 非保存を検証する。既存 npm test はコンパイル時に .test-dist を削除するため、実装担当は既存生成物の所有状態を確認してから適切な局所検証を選ぶ。
- 報告（未検証）: 独立境界: src/runtime/task-workflow-host.ts の Git 出力を使う内容観測は直接 producer の型変更に追随するが、Workflow の公開失敗方式は独立。Checkpoint Worker は observeTaskWorktreeGit の WorktreeValidation を消費するため、共有型を IPC 契約に露出する必要はない。src/recovery/checkpoint.ts は保存データ境界であり GitCommandRunner の直接利用は確認されていない。指定範囲外の別 Git runner は本調査で移行対象と断定しない。
- 報告（未検証）: 未確認: read scope が限定されているため、他の production repository や integration fixture に共有型の追加利用がないか、実装時の型検査で確認する必要がある。旧 issued Error の特定 code を注入 runner から保持することが外部契約として必要かは不明。必要なら明示 variant を採用し、任意の thrown Error との区別を保つ。実 Git の Worktree/path 統合検証、native/macOS 検証は後続の適切な環境へ延期し、今回の fake 検証成功をその証拠としない。

## Follow-up

- 実装タスクでは、注入 runner が Worktree 固有 failure を明示的に返す必要性を確定する。不要なら二分岐の共有型で開始し、旧 issued Error の分類維持テストを安全な失敗への期待に更新する。
- 指定された read scope 外の消費者と Worker failure/timeout の既存テスト手段を、実装時に許可された範囲で確認する。
