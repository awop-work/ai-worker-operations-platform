# ローカル Git を使う回帰試験と DB 起動設定の確認

- Task: AWOP-10-35
- Worker: coordinator
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-18T04:30:13Z

通常テストの前回実行から除外していた Continuity、C6 Live Transport、Git Reconciliation の3ファイルを実行した。53件のうち40件が成功し、失敗は0件。DBを使う Continuity の12件とインストール済み Runner を使う C6 の1件は、この実行ではスキップされた。

Git Reconciliation の5件はすべて成功した。リモートの更新と競合した push の停止、通知の欠落後に二重実行しない照合、Snapshot が古い場合の書き込み拒否、履歴の違いを確認した。Continuity の契約参照拒否と、C6 の固定 Worktree の確認も成功した。Git の履歴作成や push の宛先は使い捨てのローカルリポジトリに限り、終了後の一時リポジトリの削除を確認した。

実行入力の SHA-256 は Control Plane が `3bf9517906236b94e1b5ead4596e9b334aa02bbd61ef6932fcd8544d6c1371b5`、Protocol が `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。テスト結果の SHA-256 は `57f176f1f44e6932a88d1cf7360c1d289b5b91c7e759ebf5bde0d6a3e701e88a`。

共有 DB 起動 Action を呼ぶワークフロー2本を YAML として解析し、4ジョブすべてで実行 ID と試行番号を含むコンテナ名を割り当て、`always()` の後始末がそのコンテナだけを対象にすることを確認した。容量不足時に一括削除する処理は起動 Action に残っていない。この確認はローカルの設定検査であり、GitHub Actions 上の実行結果は未計測。
