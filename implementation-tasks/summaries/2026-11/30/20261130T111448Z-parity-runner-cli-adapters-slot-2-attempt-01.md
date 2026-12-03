# parity-runner-cli-adapters 実行Summary

- Task: parity-runner-cli-adapters
- Worker: slot-2
- Attempt: 8e720ff6-6c83-4382-963b-8c5e22274131
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T11:14:48.210Z

## 実行結果

84ab9b8 と f25d5bc の指定範囲を静的に比較し、CLI 引数の共通点と、会話時の出力処理および availability probe の時間制限の差を確認した。全モードの実行経路とタイムアウトの網羅的な比較は完了していない。

## 変更Path

- なし

## 検証

- git diff --stat 84ab9b8 f25d5bc -- 指定された read scope: 差分の構成を確認。Git は一時キャッシュを作成できない警告を出したが、差分は表示された。
- git show 各 revision の対象ファイル: 指定範囲の実装を読み取り専用で確認。テストや CLI の実行は行っていない。

## Findings

- 報告（未検証）: 確認した共通点: Task の CLI 準備は両 revision とも Codex に EXPLORE・IMPLEMENTATION・EVALUATION・SUPERVISION を許可し、IMPLEMENTATION のみ workspace-write、他は read-only。Claude は IMPLEMENTATION のみで、VALIDATION は両 CLI とも拒否する。旧版 src/runtime/cli-adapters/local-cli-adapter.ts:927-948、新版 crates/awop-runner/src/cli_adapters/mod.rs:492-499,530-549 と codex.rs:35-62。
- 報告（未検証）: 確認した共通点: 会話は Codex の exec --json --skip-git-repo-check --sandbox read-only、Claude の -p --output-format json を使い、入力を stdin に渡す。intake または承認済み計画の会話では Claude のツールを Read,Glob,Grep に限定し MCP を空にする。旧版 src/runtime/cli-adapters/local-cli-adapter.ts:522,727-737、新版 crates/awop-runner/src/cli_adapters/mod.rs:423-457、cli_adapters/codex.rs:3-14、cli_adapters/claude.rs:3-22。
- 報告（未検証）: 確認した差: 非構造化会話で Claude が JSON の result ラッパーを返す場合、旧版は result を取り出して文字列なら会話テキストに変換する。新版は構造化 intake の場合に限り result を取り出し、非構造化の場合はラッパー自体を payload 候補としてプロトコル検証に渡す。したがって同じ出力に対する結果の受理経路が異なる。旧版 src/runtime/cli-adapters/local-cli-adapter.ts:291-311,751-761、新版 crates/awop-runner/src/cli_adapters/claude.rs:24-27 と cli_adapters/mod.rs:229-269,290-305。
- 報告（未検証）: 確認した差: 旧版の明示的な availability 呼び出しには 5 秒のタイマーがあるが、会話開始時の availability 呼び出しはそのタイマーを経由しない。新版は会話開始時にも availability::inspect を使い、その version・authentication probe 全体に 5 秒の期限を設ける。これは会話本体の実行時間制限ではない。旧版 src/runtime/cli-adapters/local-cli-adapter.ts:609-620,897-910、新版 crates/awop-runner/src/cli_adapters/mod.rs:400-422 と cli_adapters/availability.rs:58-80。
- 報告（未検証）: 確認した共通点: 会話の既定上限は入力 4 MiB、stdout 128 KiB。Codex は最後の agent_message を採用し、Claude は stdout 全体を JSON として解析する。旧版 src/runtime/cli-adapters/local-cli-adapter.ts:53-55,438-487、新版 crates/awop-runner/src/cli_adapters/mod.rs:441-457,475-487、cli_adapters/codex.rs:16-33、cli_adapters/claude.rs:24-27。
- 報告（未検証）: 確認した共通点: 会話の作業ディレクトリは、選択された登録済み repository または中立 workspace を基にし、intake の snapshot がある場合はその workspace を使う。旧版 src/runtime/runner-conversation-production-host.ts:283-288,315-319 と cli-adapters/local-cli-adapter.ts:696-700,737、新版 crates/awop-runner/src/conversation/host.rs:297-305,415-439,454-459。
- 報告（未検証）: 確認した共通点: 旧 Task host は worktree 内の request.json を読むよう prompt に指示し、Codex の最終メッセージまたは Claude が書く result.json に nonce と workflow を要求して検証する。新版の CLI 引数準備自体は prompt と、Codex の任意の output-last-message パスを受け取るが、それだけでは Task 結果の受理を意味しない。旧版 src/runtime/task-workflow-host.ts:299-319,365-383、新版 crates/awop-runner/src/cli_adapters/mod.rs:518-548 と cli_adapters/codex.rs:35-62。

## Follow-up

- 非構造化 Claude result ラッパーがプロトコル検証でどの結果になるか、指定された範囲内の追加証拠または許可されたテストで確認する。
- Task と会話の残るタイムアウト、prompt、結果受理経路の全モードを比較する。
