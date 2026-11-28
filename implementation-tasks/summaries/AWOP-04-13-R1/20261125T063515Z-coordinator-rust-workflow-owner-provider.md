# AWOP-04-13-R1 Rust Workflow の CLI 選択

- Outcome: partial
- Worker: Coordinator
- Execution Repository: runner
- Updated At: 2026-11-25T06:35:15Z

Workflow の AI CLI は、現在の Owner／Task／Execution／Runner／Session／Restore Generation をローカルの受領記録と照合し、保存されている CLI を選ぶ形にした。入力の trace も同じ Worktree 所有範囲に束縛する。別リポジトリ、旧世代、利用者判断待ちは実行前に拒否する。

変更は `crates/awop-runner/src/workflow/dispatch.rs`。現行の受領記録で実行要求を作り、旧世代・別リポジトリ・判断待ちの入力ではプロセス起動を依頼しないことを fixture で確認した。反映後のライブラリテスト235件、統合テスト2件が通過した。

今回の変更を重ねた R3 VM 候補もライブラリテスト239件と統合テスト2件が通過した。Protocol はローカル候補のため、固定リビジョン照合1件を除外した。実 VM Guest の起動は未検証。

現在のインストール済み起動には通常 TaskHost がない。実行を許可された Worktree の保持、CLI の起動と停止、構造化結果の読取と結果配送を同じ起動経路でつなぐ確認が残る。
