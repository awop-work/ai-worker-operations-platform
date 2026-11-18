# runner-workflow-host-test-options-review-20261116 実行Summary

- Task: runner-workflow-host-test-options-review-20261116
- Worker: slot-1
- Attempt: 99c3fb64-ae81-40e0-9c20-6b5bf5b461cc
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-16T14:57:00.633Z

## 実行結果

既存の安全な部分テストと、Git commit を必要とする具体的なファイル検証を特定した。ファイルの変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- 未実行（検証結果の報告なし）

## Findings

- 報告（未検証）: 観察: tests/unit/awop-04-13-runner-workflow.test.ts:139 の「exit zero does not promote missing, stale or private domain output」は、モック Host を通して欠落・古い trace・秘密らしい値・ローカルパスを含む結果の拒否を検証する。Git、外部サービス、ユーザーデータの変更は不要だが、実ファイルの channel guard は通らない。
- 報告（未検証）: 観察: tests/unit/awop-04-13-runner-workflow.test.ts:379 の各「read-only … Codex keeps its source sandbox and separate fixed result output」は、読み取り専用 sandbox と固定の結果ファイル引数を検証する純粋なテストである。これも実ファイルの安全性は検証しない。
- 報告（未検証）: 観察: tests/integration/awop-04-13-runner-workflow.test.ts:228 の channel ケースは、正常結果、nonce・trace 不一致、秘密値・パス、symlink、サイズ超過、request・directory の差し替え、再読込拒否を実 Host で検証する。ただし独立テストではなく、同ファイル:37 の大きなテスト内にあり、:38-65 で一時ディレクトリへの現在のリポジトリのローカル clone、Git ref・worktree の準備と content observation を必要とする。明示的な commit や push はない。
- 報告（未検証）: 観察: tests/integration/awop-04-13-runner-workflow.test.ts:272 の content observation テストは、追加・削除・実行権限、偽の変更一覧、Validation 中の変更と復元、異物 channel を検証するが、:277-281 で一時 Git リポジトリに baseline commit を作るため、commit 禁止条件では実行できない。src/runtime/task-workflow-host.ts:171-185 は実際に base commit の検証、祖先確認、tree の読み取りを要求する。
- 報告（未検証）: 提案: 実 Host の EXPLORE channel ケースを独立させ、一時ディレクトリ上のファイルを用い、worktree 境界検証のみを制御可能なテスト境界に置く。正常結果、誤 nonce、symlink、hard link、サイズ超過、request・親ディレクトリの差し替え、消費後の再読込を確認する。実際の lstat・open・読み取りはモックせず、src/runtime/task-workflow-host.ts:26-68 と :354-385 の guard を通す。現在の helper は非公開であり、既存の境界検証を通す方法を含めた小さなテスト用 seam が必要かは未確認。
- 報告（未検証）: 提案: 変更ファイルの検証には一時ファイルと固定された Git 観測応答を組み合わせ、通常ファイル、symlink・hard link、サイズ超過、親ディレクトリ差し替え、読み取り中の変化を確認する。src/runtime/task-workflow-host.ts:126-166 の実ファイル操作を維持し、Git tree・index・HEAD 応答を一貫させる。これは実 Git と worktree 境界の統合検証の代替にはならない。

## Follow-up

- なし
