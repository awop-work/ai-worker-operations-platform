# Continuity テストの Worktree 戻り値対応

- Task: AWOP-10-35
- Worker: coordinator
- Execution Repository: control-plane、runner、protocol
- Updated At: 2026-11-18T04:45:50Z

Control Plane の `tests/fixtures/task-workflow-runner-process.ts` を、現行 Runner の Worktree API に合わせた。Worktree を準備・取得する際に `ok` を確認してから `value` を読み、従来の ID・ブランチ照合に渡す。通常実行と Finalizer の両方で同じ確認を使う。変更はテスト補助ファイル1件で、製品実装に差分はない。

専用 DB に対する修正前の実行は、隔離用の一時ディレクトリを子プロセスに渡した状態で24件中20件成功、4件失敗。修正案で Explore の1件を選択実行すると成功し、スキップは0件だった。隔離コピーで変更を含む型検査と対象 Lint が通り、テストした修正案と反映済みファイルが一致することを確認した。反映後の `git diff --check` も成功した。

修正済み補助ファイルの SHA-256 は `07557e3fd5ae533f2f9f2074022502c7eec9393e7f4d56d47a003ff23bd49e28`。既存の [Critical DB 108件の実行](20261118T024314Z-coordinator-critical-full-current.md) はこの補助ファイルを使用しない。実 Git の単独検証は [ローカル Git 検証記録](20261118T043013Z-coordinator-local-git-and-ci-checks.md) に記載した。

反映後は独立した所有スキーマで残る3件を個別に実行し、3件成功、失敗・スキップ0件。正常経路で DONE に到達し、検証に失敗した場合とリモート統合を確認できない場合は、仕様どおり処理が進まなかった。いずれも共通のテスト結果検査を通過し、一時 DB コンテナの削除を確認した。修正した関数を呼ぶのは再検証した4ケースであり、別の20ケースは修正前の成功記録に対応する。

反映後の Control Plane 入力 SHA-256 は `5afb7718daff63c99c1a5e73a38a42a7bd8023dec42f0c01b1ad443e906a1add`、Runner は `1f01e706b42c21dc2961b4da8e4fe6d8df28fc42bc9c5803328da276f39f7700`、Protocol は `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。3件の集計結果の SHA-256 は `d5b0666719c2ab23ced536779566713af34f8ef12428c5193e66c222016ad1ae`。

インストール済み Runner を使う C6 実環境ケース1件と、AWOP-10-35 の未受入タスクは残る。[Map 承認の入力照合レビュー](../AWOP-10-35-C9-INPUT-IDENTITY-REVIEW-20261118/20261118T032625Z-slot-1-attempt-01.md) は受け入れた。Map 承認そのものと共有 DB 起動 Action の検証タスクは、追加証拠による再評価後も着手基準に達していない。
